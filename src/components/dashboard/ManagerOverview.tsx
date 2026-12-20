"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Package,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { api } from "@/lib/api";
import { extractApiList, getApiErrorMessage } from "@/lib/data";
import { formatCurrency, formatNumber } from "@/lib/format";
import { normalizeCategory, normalizePackage } from "@/lib/normalizers";
import type {
  Booking,
  BookingStatus,
  Category,
  Package as CateringPackage,
} from "@/types";

const ACTIVE_EVENT_STATUSES = new Set<BookingStatus>([
  "Confirmed",
  "Preparation",
  "In Progress",
]);

const STATUS_COLORS: Record<BookingStatus, string> = {
  Pending: "#8a5a00",
  Confirmed: "#166534",
  Preparation: "#1d4ed8",
  "In Progress": "#6d28d9",
  Completed: "#0f766e",
  Rejected: "#b42318",
  Cancelled: "#6b5a4e",
};

const STATUS_ORDER: BookingStatus[] = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
];

const tooltipStyle = {
  borderRadius: 12,
  borderColor: "#e6d8c8",
  background: "#fffdf9",
  color: "#231a14",
  fontSize: 12,
} as const;

type ReferenceState =
  | { status: "loading" }
  | {
      status: "success";
      packages: CateringPackage[];
      categories: Category[];
    }
  | { status: "error"; message: string };

interface MonthlyRevenuePoint {
  key: string;
  label: string;
  fullLabel: string;
  revenue: number;
}

interface StatusDatum {
  name: BookingStatus;
  value: number;
  color: string;
}

interface PopularPackage {
  key: string;
  packageId: string;
  name: string;
  image?: string;
  categoryName: string;
  pricePerPerson?: number;
  bookings: number;
  confirmed: number;
  paidRevenue: number;
}

function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
}

function getLastSixMonths(): MonthlyRevenuePoint[] {
  const now = new Date();
  const months: MonthlyRevenuePoint[] = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    months.push({
      key,
      label: date.toLocaleString("en-US", { month: "short" }),
      fullLabel: date.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
      }),
      revenue: 0,
    });
  }

  return months;
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading overview" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

function ChartEmptyState({ message }: { message: string }) {
  return (
    <div className="mt-5 flex h-60 items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

export function ManagerOverview() {
  const { state: bookingsState, refresh: refreshBookings } =
    useBookings("manager");
  const [referenceState, setReferenceState] = useState<ReferenceState>({
    status: "loading",
  });
  const [referenceAttempt, setReferenceAttempt] = useState(0);

  const refresh = useCallback(() => {
    setReferenceState({ status: "loading" });
    refreshBookings();
    setReferenceAttempt((current) => current + 1);
  }, [refreshBookings]);

  useEffect(() => {
    let active = true;

    async function loadReferenceData() {
      try {
        const [packagesPayload, categoriesPayload] = await Promise.all([
          api.get<unknown>("/packages/mine", { cache: "no-store" }),
          api.get<unknown>("/categories", {
            token: null,
            cache: "no-store",
          }),
        ]);
        if (!active) return;

        const packages = extractApiList(packagesPayload)
          .map((item, index) => normalizePackage(item, index))
          .filter((item): item is CateringPackage => item !== null);

        const categories = extractApiList(categoriesPayload)
          .map((item, index) => normalizeCategory(item, index))
          .filter((item): item is Category => item !== null);

        setReferenceState({ status: "success", packages, categories });
      } catch (error) {
        if (!active) return;
        setReferenceState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load your packages and categories. Please try again.",
          ),
        });
      }
    }

    void loadReferenceData();

    return () => {
      active = false;
    };
  }, [referenceAttempt]);

  const bookings = useMemo<Booking[]>(
    () => (bookingsState.status === "success" ? bookingsState.bookings : []),
    [bookingsState],
  );

  const packages = useMemo<CateringPackage[]>(
    () =>
      referenceState.status === "success" ? referenceState.packages : [],
    [referenceState],
  );

  const categories = useMemo<Category[]>(
    () =>
      referenceState.status === "success" ? referenceState.categories : [],
    [referenceState],
  );

  const derived = useMemo(() => {
    const categoryNames = new Map(
      categories.map((category) => [category._id, category.name]),
    );

    let paidRevenue = 0;
    let paidBookings = 0;
    const statusCounts = new Map<BookingStatus, number>();
    const packageStats = new Map<
      string,
      {
        packageId: string;
        name: string;
        image?: string;
        categoryId: string;
        bookings: number;
        confirmed: number;
        paidRevenue: number;
      }
    >();

    for (const booking of bookings) {
      statusCounts.set(
        booking.status,
        (statusCounts.get(booking.status) ?? 0) + 1,
      );

      if (booking.paymentStatus === "Paid") {
        paidRevenue += booking.totalAmount;
        paidBookings += 1;
      }

      if (booking.status === "Rejected" || booking.status === "Cancelled") {
        continue;
      }

      const snapshot = booking.packageSnapshot;
      const packageId = snapshot?.packageId || booking.packageId || "";
      const name = snapshot?.name || "Catering package";
      const key = packageId || name;
      const existing = packageStats.get(key);

      if (existing) {
        existing.bookings += 1;
        if (booking.status !== "Pending") existing.confirmed += 1;
        if (booking.paymentStatus === "Paid") {
          existing.paidRevenue += booking.totalAmount;
        }
      } else {
        packageStats.set(key, {
          packageId,
          name,
          image: snapshot?.image,
          categoryId: snapshot?.categoryId ?? "",
          bookings: 1,
          confirmed: booking.status !== "Pending" ? 1 : 0,
          paidRevenue:
            booking.paymentStatus === "Paid" ? booking.totalAmount : 0,
        });
      }
    }

    const monthlyRevenue = getLastSixMonths();
    const monthIndex = new Map(
      monthlyRevenue.map((month, index) => [month.key, index]),
    );

    for (const booking of bookings) {
      if (booking.paymentStatus !== "Paid") continue;
      const rawDate = booking.eventDate || booking.createdAt;
      if (!rawDate) continue;
      const date = new Date(rawDate);
      if (Number.isNaN(date.getTime())) continue;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const index = monthIndex.get(key);
      if (index !== undefined) {
        monthlyRevenue[index].revenue += booking.totalAmount;
      }
    }

    const statusData: StatusDatum[] = STATUS_ORDER.map((status) => ({
      name: status,
      value: statusCounts.get(status) ?? 0,
      color: STATUS_COLORS[status],
    })).filter((entry) => entry.value > 0);

    const packageById = new Map(packages.map((pkg) => [pkg._id, pkg]));

    const popularPackages: PopularPackage[] = Array.from(packageStats.values())
      .map((stat) => {
        const pkg = packageById.get(stat.packageId);
        const categoryId = pkg?.categoryId || stat.categoryId;
        return {
          key: stat.packageId || stat.name,
          packageId: stat.packageId,
          name: pkg?.name ?? stat.name,
          image: pkg?.image ?? stat.image,
          categoryName: categoryNames.get(categoryId) ?? "Uncategorized",
          pricePerPerson: pkg?.pricePerPerson,
          bookings: stat.bookings,
          confirmed: stat.confirmed,
          paidRevenue: stat.paidRevenue,
        };
      })
      .sort(
        (a, b) =>
          b.bookings - a.bookings ||
          b.paidRevenue - a.paidRevenue ||
          a.name.localeCompare(b.name),
      )
      .slice(0, 5);

    const pendingRequests = bookings.filter(
      (booking) => booking.status === "Pending",
    );
    const upcomingEvents = bookings.filter((booking) =>
      ACTIVE_EVENT_STATUSES.has(booking.status),
    );
    const activePackages = packages.filter(
      (pkg) => pkg.isActive && !pkg.isDeleted,
    );

    return {
      categoryNames,
      paidRevenue,
      paidBookings,
      monthlyRevenue,
      statusData,
      popularPackages,
      pendingRequests,
      upcomingEvents,
      activePackages,
    };
  }, [bookings, categories, packages]);

  const header = (
    <DashboardPageHeader
      role="manager"
      title="Overview"
      description="Track revenue, booking status, and your best-performing packages at a glance."
      action={
        <Button asChild size="sm">
          <Link href="/dashboard/manager/packages/new">
            Create package
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      }
    />
  );

  const isLoading =
    bookingsState.status === "loading" || referenceState.status === "loading";

  if (isLoading) {
    return (
      <div className="space-y-6">
        {header}
        <OverviewSkeleton />
      </div>
    );
  }

  const errorMessage =
    bookingsState.status === "error"
      ? bookingsState.message
      : referenceState.status === "error"
        ? referenceState.message
        : null;

  if (errorMessage) {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title="We couldn't load your overview"
          description={errorMessage}
          onRetry={refresh}
        />
      </div>
    );
  }

  const {
    paidRevenue,
    paidBookings,
    monthlyRevenue,
    statusData,
    popularPackages,
    pendingRequests,
    upcomingEvents,
    activePackages,
  } = derived;

  return (
    <div className="space-y-6">
      {header}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Received revenue"
          value={formatCurrency(paidRevenue)}
          description={`${formatNumber(paidBookings)} paid booking${paidBookings === 1 ? "" : "s"} across your events.`}
          icon={Wallet}
          tone="success"
          href="/dashboard/manager/payments"
        />
        <StatCard
          title="Pending requests"
          value={String(pendingRequests.length)}
          description={`${bookings.length} total booking request${bookings.length === 1 ? "" : "s"}.`}
          icon={Clock}
          tone="warning"
          href="/dashboard/manager/bookings"
        />
        <StatCard
          title="Upcoming events"
          value={String(upcomingEvents.length)}
          description="Confirmed events in preparation or progress."
          icon={CalendarDays}
          href="/dashboard/manager/events"
        />
        <StatCard
          title="Active packages"
          value={String(activePackages.length)}
          description={`${packages.length} package${packages.length === 1 ? "" : "s"} in your workspace.`}
          icon={Package}
          href="/dashboard/manager/packages"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Monthly revenue
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Paid booking totals by event month over the last six months.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
              <Wallet className="size-3.5" aria-hidden="true" />
              {formatCurrency(paidRevenue)} received
            </span>
          </div>

          {bookings.length === 0 ? (
            <ChartEmptyState message="No booking activity yet. Monthly revenue will appear once customers book and pay for your packages." />
          ) : (
            <div className="mt-5 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyRevenue}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e6d8c8"
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#6b5a4e", fontSize: 12 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={60}
                    tick={{ fill: "#6b5a4e", fontSize: 12 }}
                    tickFormatter={(value) =>
                      formatCompactCurrency(Number(value))
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(178, 58, 22, 0.06)" }}
                    contentStyle={tooltipStyle}
                    formatter={(value) => [
                      formatCurrency(Number(value)),
                      "Revenue",
                    ]}
                    labelFormatter={(label, payload) => {
                      const point = payload?.[0]?.payload as
                        | MonthlyRevenuePoint
                        | undefined;
                      return point?.fullLabel ?? String(label);
                    }}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="#b23a16"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Booking status mix
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every booking request by its current workflow status.
            </p>
          </div>

          {statusData.length === 0 ? (
            <ChartEmptyState message="No booking status data yet. Incoming requests will be grouped here." />
          ) : (
            <div className="mt-5 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, name) => [
                        `${formatNumber(Number(value))} booking${Number(value) === 1 ? "" : "s"}`,
                        String(name),
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="space-y-2.5">
                {statusData.map((entry) => (
                  <li
                    key={entry.name}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: entry.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-muted-foreground">
                        {entry.name}
                      </span>
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatNumber(entry.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Popular packages
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your most requested packages, ranked by active booking requests.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/manager/packages">Manage packages</Link>
          </Button>
        </div>

        {popularPackages.length === 0 ? (
          <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-dashed border-border bg-background/60 p-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
              No package bookings yet. Once customers request your packages,
              your top performers will appear here.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/manager/packages/new">
                Create a package
              </Link>
            </Button>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  <th scope="col" className="w-12 py-2.5 pr-3 font-semibold">
                    #
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-semibold">
                    Package
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-semibold">
                    Category
                  </th>
                  <th scope="col" className="py-2.5 pr-4 text-right font-semibold">
                    Requests
                  </th>
                  <th scope="col" className="py-2.5 text-right font-semibold">
                    Paid revenue
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {popularPackages.map((pkg, index) => (
                  <tr key={pkg.key}>
                    <td className="py-3 pr-3">
                      <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {index + 1}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        {pkg.image ? (
                          <div
                            role="img"
                            aria-label={`${pkg.name} cover`}
                            className="size-11 shrink-0 rounded-lg border border-border bg-accent/40 bg-cover bg-center"
                            style={{
                              backgroundImage: `url("${pkg.image.replace(/"/g, "%22")}")`,
                            }}
                          />
                        ) : (
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-accent/40 text-primary">
                            <UtensilsCrossed
                              className="size-5"
                              aria-hidden="true"
                            />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {pkg.name}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {pkg.pricePerPerson !== undefined
                              ? `${formatCurrency(pkg.pricePerPerson)} per person`
                              : `${formatNumber(pkg.confirmed)} confirmed`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {pkg.categoryName}
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-foreground">
                      {formatNumber(pkg.bookings)}
                    </td>
                    <td className="py-3 text-right font-semibold text-foreground">
                      {formatCurrency(pkg.paidRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
