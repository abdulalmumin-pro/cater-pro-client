"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Package,
  ReceiptText,
  Tags,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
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
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";
import { getApiErrorMessage } from "@/lib/data";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { BookingStatus } from "@/types";
import type {
  AdminMonthlyPoint,
  AdminOverviewData,
  AdminOverviewStats,
} from "@/types/admin";

type OverviewState =
  | { status: "loading" }
  | { status: "success"; overview: AdminOverviewData }
  | { status: "error"; message: string };

const STATUS_COLORS: Record<BookingStatus, string> = {
  Pending: "#8a5a00",
  Confirmed: "#166534",
  Preparation: "#1d4ed8",
  "In Progress": "#6d28d9",
  Completed: "#0f766e",
  Rejected: "#b42318",
  Cancelled: "#6b5a4e",
};

const tooltipStyle = {
  borderRadius: 12,
  borderColor: "#e6d8c8",
  background: "#fffdf9",
  color: "#231a14",
  fontSize: 12,
} as const;

function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading overview" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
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

function buildStatCards(stats: AdminOverviewStats) {
  return [
    {
      title: "Total revenue",
      value: formatCurrency(stats.paidRevenue),
      description: `${formatNumber(stats.paidBookings)} paid booking${stats.paidBookings === 1 ? "" : "s"} across the platform.`,
      icon: Wallet,
      tone: "success" as const,
      href: "/dashboard/admin/transactions",
    },
    {
      title: "Total bookings",
      value: formatNumber(stats.totalBookings),
      description: `${formatNumber(stats.pendingBookings)} pending · ${formatNumber(stats.activeBookings)} active · ${formatNumber(stats.completedBookings)} completed.`,
      icon: CalendarCheck,
      tone: "primary" as const,
      href: "/dashboard/admin/bookings",
    },
    {
      title: "Customers",
      value: formatNumber(stats.totalCustomers),
      description: "Registered customer accounts on CaterPro.",
      icon: Users,
      tone: "primary" as const,
      href: "/dashboard/admin/customers",
    },
    {
      title: "Managers",
      value: formatNumber(stats.totalManagers),
      description: `${formatNumber(stats.activeManagers)} active manager account${stats.activeManagers === 1 ? "" : "s"}.`,
      icon: UserCog,
      tone: "primary" as const,
      href: "/dashboard/admin/managers",
    },
    {
      title: "Active packages",
      value: formatNumber(stats.activePackages),
      description: `${formatNumber(stats.totalPackages)} package${stats.totalPackages === 1 ? "" : "s"} across ${formatNumber(stats.totalCategories)} categor${stats.totalCategories === 1 ? "y" : "ies"}.`,
      icon: Package,
      tone: "success" as const,
      href: "/dashboard/admin/packages",
    },
    {
      title: "Awaiting payment",
      value: formatNumber(stats.awaitingPaymentCount),
      description: `${formatCurrency(stats.awaitingPaymentAmount)} outstanding from unpaid or failed bookings.`,
      icon: Clock,
      tone: "warning" as const,
      href: "/dashboard/admin/transactions",
    },
  ];
}

export function AdminOverview() {
  const [state, setState] = useState<OverviewState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadOverview() {
      setState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminOverviewData;
        }>("/overview");
        if (!active) return;
        setState({ status: "success", overview: response.data });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load the platform overview. Please try again.",
          ),
        });
      }
    }

    void loadOverview();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const statusData = useMemo(() => {
    if (state.status !== "success") return [];
    return state.overview.statusData
      .filter((entry) => entry.count > 0)
      .map((entry) => ({
        name: entry.status,
        value: entry.count,
        color: STATUS_COLORS[entry.status],
      }));
  }, [state]);

  const header = (
    <DashboardPageHeader
      role="admin"
      title="Overview"
      description="Track platform revenue, bookings, accounts, and catalog activity at a glance."
      action={
        <Button asChild size="sm">
          <Link href="/dashboard/admin/packages">
            Review packages
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      }
    />
  );

  if (state.status === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <OverviewSkeleton />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title="We couldn't load the platform overview"
          description={state.message}
          onRetry={refresh}
        />
      </div>
    );
  }

  const { stats, monthly, recentBookings, topPackages } = state.overview;
  const cards = buildStatCards(stats);

  return (
    <div className="space-y-6">
      {header}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            description={card.description}
            icon={card.icon}
            tone={card.tone}
            href={card.href}
          />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Revenue &amp; booking activity
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Paid revenue by event month and new bookings created over the
                last six months.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
              <Wallet className="size-3.5" aria-hidden="true" />
              {formatCurrency(stats.paidRevenue)} received
            </span>
          </div>

          {stats.totalBookings === 0 ? (
            <ChartEmptyState message="No booking activity yet. Monthly revenue and booking trends will appear once customers start booking packages." />
          ) : (
            <div className="mt-5 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={monthly}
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
                    yAxisId="revenue"
                    tickLine={false}
                    axisLine={false}
                    width={60}
                    tick={{ fill: "#6b5a4e", fontSize: 12 }}
                    tickFormatter={(value) =>
                      formatCompactCurrency(Number(value))
                    }
                  />
                  <YAxis
                    yAxisId="bookings"
                    orientation="right"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={32}
                    tick={{ fill: "#6b5a4e", fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelFormatter={(label, payload) => {
                      const point = payload?.[0]?.payload as
                        | AdminMonthlyPoint
                        | undefined;
                      return point?.fullLabel ?? String(label);
                    }}
                    formatter={(value, name) => {
                      if (name === "revenue") {
                        return [formatCurrency(Number(value)), "Revenue"];
                      }
                      return [
                        `${formatNumber(Number(value))} booking${Number(value) === 1 ? "" : "s"}`,
                        "New bookings",
                      ];
                    }}
                  />
                  <Bar
                    yAxisId="revenue"
                    dataKey="revenue"
                    name="revenue"
                    fill="#b23a16"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={40}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="bookings"
                    type="monotone"
                    dataKey="bookings"
                    name="bookings"
                    stroke="#166534"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "#166534" }}
                    activeDot={{ r: 5 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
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
              Every platform booking grouped by its current workflow status.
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

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Recent bookings
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The newest booking requests across every manager.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/admin/bookings">View all bookings</Link>
            </Button>
          </div>

          {recentBookings.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-background/60 p-5 text-sm text-muted-foreground">
              No bookings have been placed yet. New requests will appear here
              as soon as customers book a package.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border/70">
              {recentBookings.map((booking) => (
                <li
                  key={booking._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {booking.eventType} ·{" "}
                      {booking.packageSnapshot?.name ??
                        booking.packageName ??
                        "Catering package"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {booking.customerName || "Customer"} ·{" "}
                      {formatDate(booking.eventDate)} ·{" "}
                      {formatCurrency(booking.totalAmount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={booking.status} />
                    <StatusBadge
                      status={booking.paymentStatus}
                      kind="payment"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Top packages
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Most requested packages across all managers.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/admin/packages">Manage packages</Link>
            </Button>
          </div>

          {topPackages.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-background/60 p-5 text-sm text-muted-foreground">
              No package booking activity yet. Popular packages will be ranked
              here once requests come in.
            </p>
          ) : (
            <ol className="mt-4 space-y-2.5">
              {topPackages.map((pkg, index) => (
                <li
                  key={pkg.packageId || pkg.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {pkg.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {formatNumber(pkg.bookings)} booking
                        {pkg.bookings === 1 ? "" : "s"} ·{" "}
                        {formatCurrency(pkg.revenue)} paid
                      </p>
                    </div>
                  </div>
                  <ReceiptText
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-xs">
        <p className="flex items-center gap-2">
          <Tags className="size-4 text-primary" aria-hidden="true" />
          Manage categories, packages, customers, managers, bookings, and
          transactions from the admin workspace.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/admin/categories">Manage categories</Link>
        </Button>
      </div>
    </div>
  );
}
