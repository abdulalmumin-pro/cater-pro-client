import { NextResponse } from "next/server";
import {
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  type BookingStatus,
  type PaymentStatus,
} from "@/types";
import type {
  AdminMonthlyPoint,
  AdminOverviewData,
  AdminPaymentDatum,
  AdminStatusDatum,
  AdminTopPackage,
} from "@/types/admin";
import {
  asDocument,
  getAdminDbs,
  jsonError,
  listAdminBookings,
  listAdminPackages,
  listCategories,
  listManagers,
  PAYMENTS_COLLECTION,
  readNumber,
  readString,
  requireAdmin,
  stringifyId,
  toIsoString,
  type AnyDocument,
} from "@/lib/admin-server";

const ACTIVE_STATUSES = new Set<BookingStatus>([
  "Confirmed",
  "Preparation",
  "In Progress",
]);

const AWAITING_PAYMENT_STATUSES = new Set<PaymentStatus>([
  "Unpaid",
  "Pending",
  "Failed",
]);

function getLastSixMonths(): AdminMonthlyPoint[] {
  const now = new Date();
  const months: AdminMonthlyPoint[] = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1),
    );
    months.push({
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      fullLabel: date.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
      revenue: 0,
      bookings: 0,
    });
  }

  return months;
}

function getMonthKey(value: string | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function isPaymentStatus(value: string): value is PaymentStatus {
  return (PAYMENT_STATUSES as readonly string[]).includes(value);
}

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  try {
    const { appDb, authDb } = await getAdminDbs();
    const [
      managers,
      packages,
      categories,
      bookings,
      rawPayments,
      totalCustomers,
    ] = await Promise.all([
      listManagers(appDb, authDb),
      listAdminPackages(appDb, authDb),
      listCategories(appDb),
      listAdminBookings(appDb, authDb),
      appDb.collection(PAYMENTS_COLLECTION).find({}).toArray(),
      authDb
        .collection("user")
        .countDocuments({ $or: [{ role: "customer" }, { role: null }] }),
    ]);

    const paymentRecords = rawPayments
      .map((raw) => asDocument(raw))
      .filter((record): record is AnyDocument => record !== null);

    const monthly = getLastSixMonths();
    const monthIndex = new Map(
      monthly.map((month, index) => [month.key, index]),
    );

    const statusCounts = new Map<BookingStatus, number>();
    const paymentCounts = new Map<PaymentStatus, number>();
    const paymentAmounts = new Map<PaymentStatus, number>();
    const packageStats = new Map<
      string,
      { packageId: string; name: string; bookings: number; revenue: number }
    >();

    let paidRevenue = 0;
    const paidBookingIds = new Set<string>();
    const paidAmountByBookingId = new Map<string, number>();

    for (const record of paymentRecords) {
      const amount = readNumber(record, "amount") ?? 0;
      const status = readString(record, "status");

      if (status && isPaymentStatus(status)) {
        paymentCounts.set(status, (paymentCounts.get(status) ?? 0) + 1);
        paymentAmounts.set(status, (paymentAmounts.get(status) ?? 0) + amount);
      }

      if (status !== "Paid") continue;

      paidRevenue += amount;

      const bookingId = stringifyId(record.bookingId);
      if (bookingId) {
        paidBookingIds.add(bookingId);
        paidAmountByBookingId.set(
          bookingId,
          (paidAmountByBookingId.get(bookingId) ?? 0) + amount,
        );
      }

      const paidKey = getMonthKey(toIsoString(record.createdAt));
      const paidIndex = paidKey ? monthIndex.get(paidKey) : undefined;
      if (paidIndex !== undefined) {
        monthly[paidIndex].revenue += amount;
      }
    }

    let awaitingPaymentCount = 0;
    let awaitingPaymentAmount = 0;

    for (const booking of bookings) {
      statusCounts.set(
        booking.status,
        (statusCounts.get(booking.status) ?? 0) + 1,
      );

      const createdKey = getMonthKey(booking.createdAt);
      const createdIndex = createdKey ? monthIndex.get(createdKey) : undefined;
      if (createdIndex !== undefined) {
        monthly[createdIndex].bookings += 1;
      }

      if (
        booking.status === "Completed" &&
        AWAITING_PAYMENT_STATUSES.has(booking.paymentStatus)
      ) {
        awaitingPaymentCount += 1;
        awaitingPaymentAmount += booking.totalAmount;
      }

      if (booking.status === "Rejected" || booking.status === "Cancelled") {
        continue;
      }

      const packageId =
        booking.packageSnapshot?.packageId || booking.packageId || "";
      const packageName =
        booking.packageSnapshot?.name || booking.packageName || "Catering package";
      const key = packageId || packageName;
      const current = packageStats.get(key) ?? {
        packageId,
        name: packageName,
        bookings: 0,
        revenue: 0,
      };
      current.bookings += 1;
      current.revenue += paidAmountByBookingId.get(booking._id) ?? 0;
      packageStats.set(key, current);
    }

    const statusData: AdminStatusDatum[] = BOOKING_STATUSES.map((status) => ({
      status,
      count: statusCounts.get(status) ?? 0,
    }));

    const paymentData: AdminPaymentDatum[] = PAYMENT_STATUSES.map((status) => ({
      status,
      count: paymentCounts.get(status) ?? 0,
      amount: paymentAmounts.get(status) ?? 0,
    }));

    const topPackages: AdminTopPackage[] = Array.from(packageStats.values())
      .sort(
        (a, b) =>
          b.bookings - a.bookings ||
          b.revenue - a.revenue ||
          a.name.localeCompare(b.name),
      )
      .slice(0, 5);

    const data: AdminOverviewData = {
      stats: {
        paidRevenue,
        paidBookings: paidBookingIds.size,
        totalBookings: bookings.length,
        pendingBookings: statusCounts.get("Pending") ?? 0,
        activeBookings: Array.from(ACTIVE_STATUSES).reduce(
          (total, status) => total + (statusCounts.get(status) ?? 0),
          0,
        ),
        completedBookings: statusCounts.get("Completed") ?? 0,
        totalCustomers,
        totalManagers: managers.length,
        activeManagers: managers.filter((manager) => manager.isActive).length,
        totalPackages: packages.length,
        activePackages: packages.filter((pkg) => pkg.isActive).length,
        totalCategories: categories.length,
        awaitingPaymentCount,
        awaitingPaymentAmount,
      },
      monthly,
      statusData,
      paymentData,
      recentBookings: bookings.slice(0, 5),
      topPackages,
    };

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Failed to load admin overview:", error);
    return jsonError(
      "We couldn't load the platform overview. Please try again.",
      500,
    );
  }
}
