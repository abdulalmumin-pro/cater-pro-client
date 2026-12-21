import { api } from "@/lib/api";
import {
  extractApiRecord,
  getNumber,
  getString,
  toFiniteNumber,
} from "@/lib/data";
import {
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  type BookingStatus,
  type PaymentStatus,
} from "@/types";
import type {
  AdminStats,
  CustomerStats,
  ManagerStats,
  StatsAwaitingPaymentBooking,
  StatsAwaitingPaymentSummary,
  StatsBookingStatusCount,
  StatsMonthlyRevenuePoint,
  StatsPopularPackage,
} from "@/types/stats";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function asRecordList(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => item !== null);
}

function normalizeBookingStatus(value: unknown): BookingStatus {
  const normalized = typeof value === "string" ? value.trim() : "";
  return (
    BOOKING_STATUSES.find(
      (status) => status.toLowerCase() === normalized.toLowerCase(),
    ) ?? "Pending"
  );
}

function normalizePaymentStatus(value: unknown): PaymentStatus {
  const normalized = typeof value === "string" ? value.trim() : "";
  return (
    PAYMENT_STATUSES.find(
      (status) => status.toLowerCase() === normalized.toLowerCase(),
    ) ?? "Unpaid"
  );
}

function toIsoString(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return undefined;
}

function toIdString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value && typeof value === "object") {
    const record = value as { toString?: () => string };
    if (typeof record.toString === "function") {
      const text = record.toString();
      if (text && text !== "[object Object]") return text;
    }
  }
  return null;
}

function normalizeMonth(value: string): string | null {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}$/.test(trimmed)) return trimmed;

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function normalizeMonthlyRevenue(
  value: unknown,
): StatsMonthlyRevenuePoint[] {
  return asRecordList(value)
    .map((record) => {
      const rawMonth = getString(record, ["month", "_id", "date"]);
      const month = rawMonth ? normalizeMonth(rawMonth) : null;
      const revenue = toFiniteNumber(record.revenue);
      if (!month || revenue === null) return null;
      return { month, revenue };
    })
    .filter((point): point is StatsMonthlyRevenuePoint => point !== null);
}

function normalizeStatusDistribution(
  value: unknown,
): StatsBookingStatusCount[] {
  return asRecordList(value)
    .map((record) => {
      const rawStatus = getString(record, ["status", "_id"]);
      if (!rawStatus) return null;
      const count = getNumber(record, ["count"]);
      return {
        status: normalizeBookingStatus(rawStatus),
        count: Math.max(0, count ?? 0),
      };
    })
    .filter((entry): entry is StatsBookingStatusCount => entry !== null);
}

function normalizeTopPackages(value: unknown): StatsPopularPackage[] {
  return asRecordList(value)
    .map((record) => {
      const packageId =
        toIdString(record.packageId) ?? toIdString(record._id) ?? "";
      const name =
        getString(record, ["name", "packageName"]) ?? "Catering package";
      const bookings = getNumber(record, ["bookings"]);
      const revenue = toFiniteNumber(record.revenue);
      return {
        packageId,
        name,
        bookings: Math.max(0, bookings ?? 0),
        revenue: revenue ?? 0,
      };
    })
    .filter((pkg) => pkg.packageId || pkg.name);
}

function normalizeAwaitingBooking(
  value: unknown,
  index: number,
): StatsAwaitingPaymentBooking | null {
  const record = asRecord(value);
  if (!record) return null;

  const id = toIdString(record._id) ?? toIdString(record.id);
  const packageName =
    getString(record, ["packageName"]) ??
    getString(
      asRecord(record.packageSnapshot) ?? {},
      ["name"],
    ) ??
    "Catering package";
  const eventType = getString(record, ["eventType"]) ?? "Event";
  const guestCount = getNumber(record, ["guestCount"]);
  const totalAmount = toFiniteNumber(record.totalAmount);
  const eventDate = toIsoString(record.eventDate);
  const createdAt = toIsoString(record.createdAt);
  const customerId = toIdString(record.customerId);
  const managerId = toIdString(record.managerId);

  return {
    _id: id ?? `awaiting-${index}`,
    ...(customerId ? { customerId } : {}),
    ...(managerId ? { managerId } : {}),
    packageName,
    eventType,
    ...(eventDate ? { eventDate } : {}),
    guestCount: Math.max(0, guestCount ?? 0),
    totalAmount: totalAmount ?? 0,
    status: normalizeBookingStatus(record.status),
    paymentStatus: normalizePaymentStatus(record.paymentStatus),
    ...(createdAt ? { createdAt } : {}),
  };
}

function normalizeAwaitingPayment(
  value: unknown,
): StatsAwaitingPaymentSummary {
  const record = asRecord(value);
  if (!record) {
    return { count: 0, totalAmount: 0, bookings: [] };
  }

  const bookings = asRecordList(record.bookings)
    .map((item, index) => normalizeAwaitingBooking(item, index))
    .filter((item): item is StatsAwaitingPaymentBooking => item !== null);
  const count = getNumber(record, ["count"]) ?? bookings.length;
  const totalAmount =
    toFiniteNumber(record.totalAmount) ??
    bookings.reduce(
      (sum, booking) =>
        sum + (Number.isFinite(booking.totalAmount) ? booking.totalAmount : 0),
      0,
    );

  return {
    count: Math.max(0, count),
    totalAmount,
    bookings,
  };
}

export function normalizeCustomerStats(value: unknown): CustomerStats {
  const record = extractApiRecord(value) ?? {};
  return {
    totalBookings: getNumber(record, ["totalBookings"]) ?? 0,
    pendingBookings: getNumber(record, ["pendingBookings"]) ?? 0,
    confirmedBookings: getNumber(record, ["confirmedBookings"]) ?? 0,
    completedBookings: getNumber(record, ["completedBookings"]) ?? 0,
    totalPaid: toFiniteNumber(record.totalPaid) ?? 0,
  };
}

export function normalizeManagerStats(value: unknown): ManagerStats {
  const record = extractApiRecord(value) ?? {};
  return {
    totalPackages: getNumber(record, ["totalPackages"]) ?? 0,
    totalBookings: getNumber(record, ["totalBookings"]) ?? 0,
    totalRequests: getNumber(record, ["totalRequests"]) ?? 0,
    confirmedBookings: getNumber(record, ["confirmedBookings"]) ?? 0,
    completedBookings: getNumber(record, ["completedBookings"]) ?? 0,
    totalRevenue: toFiniteNumber(record.totalRevenue) ?? 0,
    successfulTransactions:
      getNumber(record, ["successfulTransactions"]) ?? 0,
    bookingStatusDistribution: normalizeStatusDistribution(
      record.bookingStatusDistribution,
    ),
    monthlyRevenue: normalizeMonthlyRevenue(record.monthlyRevenue),
    topPackages: normalizeTopPackages(record.topPackages),
    awaitingPayment: normalizeAwaitingPayment(record.awaitingPayment),
  };
}

export function normalizeAdminStats(value: unknown): AdminStats {
  const record = extractApiRecord(value) ?? {};
  return {
    totalCustomers: getNumber(record, ["totalCustomers"]) ?? 0,
    totalManagers: getNumber(record, ["totalManagers"]) ?? 0,
    totalPackages: getNumber(record, ["totalPackages"]) ?? 0,
    totalBookings: getNumber(record, ["totalBookings"]) ?? 0,
    completedEvents: getNumber(record, ["completedEvents"]) ?? 0,
    totalRevenue: toFiniteNumber(record.totalRevenue) ?? 0,
    bookingStatusDistribution: normalizeStatusDistribution(
      record.bookingStatusDistribution,
    ),
    monthlyRevenue: normalizeMonthlyRevenue(record.monthlyRevenue),
    topPackages: normalizeTopPackages(record.topPackages),
    awaitingPayment: normalizeAwaitingPayment(record.awaitingPayment),
  };
}

export async function fetchCustomerStats(): Promise<CustomerStats> {
  const payload = await api.get<unknown>("/customer/stats", {
    cache: "no-store",
  });
  return normalizeCustomerStats(payload);
}

export async function fetchManagerStats(): Promise<ManagerStats> {
  const payload = await api.get<unknown>("/manager/stats", {
    cache: "no-store",
  });
  return normalizeManagerStats(payload);
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const payload = await api.get<unknown>("/admin/stats", {
    cache: "no-store",
  });
  return normalizeAdminStats(payload);
}
