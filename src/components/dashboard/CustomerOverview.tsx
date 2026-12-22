"use client";

import { useCallback } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  PackageOpen,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { BookingStatusMixChart } from "@/components/dashboard/charts/BookingStatusMixChart";
import { ChartEmptyState } from "@/components/dashboard/charts/ChartEmptyState";
import {
  BOOKING_STATUS_ORDER,
  STATUS_COLORS,
  tooltipStyle,
} from "@/components/dashboard/charts/chart-utils";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { useCustomerStats } from "@/hooks/useStats";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { BookingStatus } from "@/types";

const ACTIVE_EVENT_STATUSES = new Set<BookingStatus>([
  "Confirmed",
  "Preparation",
  "In Progress",
]);

interface MonthlyBookingPoint {
  key: string;
  label: string;
  fullLabel: string;
  bookings: number;
}

function getLastSixMonths(): MonthlyBookingPoint[] {
  const now = new Date();
  const months: MonthlyBookingPoint[] = [];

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
      bookings: 0,
    });
  }

  return months;
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading overview" aria-busy="true">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function CustomerOverview() {
  const { state: bookingsState, refresh: refreshBookings } =
    useBookings("customer");
  const { state: statsState, refresh: refreshStats } = useCustomerStats();

  const refresh = useCallback(() => {
    refreshBookings();
    refreshStats();
  }, [refreshBookings, refreshStats]);

  const header = (
    <DashboardPageHeader
      role="customer"
      title="Overview"
      description="A quick snapshot of your upcoming events, recent bookings, and catering activity."
      action={
        <Button asChild size="sm">
          <Link href="/dashboard/customer/packages">
            Browse packages
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      }
    />
  );

  if (
    bookingsState.status === "loading" ||
    statsState.status === "loading"
  ) {
    return (
      <div className="space-y-6">
        {header}
        <OverviewSkeleton />
      </div>
    );
  }

  if (
    bookingsState.status === "error" ||
    statsState.status === "error"
  ) {
    const errorMessage =
      bookingsState.status === "error"
        ? bookingsState.message
        : statsState.status === "error"
          ? statsState.message
          : "";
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

  const { bookings } = bookingsState;
  const stats = statsState.stats;

  const activeEvents = bookings
    .filter((booking) => ACTIVE_EVENT_STATUSES.has(booking.status))
    .sort(
      (a, b) =>
        new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
    );

  const recentBookings = [...bookings]
    .sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, 5);

  const monthlyBookings = getLastSixMonths();
  const monthIndex = new Map(
    monthlyBookings.map((month, index) => [month.key, index]),
  );
  for (const booking of bookings) {
    const rawDate = booking.createdAt || booking.eventDate;
    if (!rawDate) continue;
    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const index = monthIndex.get(key);
    if (index !== undefined) {
      monthlyBookings[index].bookings += 1;
    }
  }

  const statusCounts = new Map<BookingStatus, number>();
  for (const booking of bookings) {
    statusCounts.set(
      booking.status,
      (statusCounts.get(booking.status) ?? 0) + 1,
    );
  }
  const statusData = BOOKING_STATUS_ORDER.map((status) => ({
    name: status,
    value: statusCounts.get(status) ?? 0,
    color: STATUS_COLORS[status],
  })).filter((entry) => entry.value > 0);

  return (
    <div className="space-y-6">
      {header}

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Total bookings"
          value={formatNumber(stats.totalBookings)}
          description="All catering requests on your account."
          icon={CalendarCheck}
          href="/dashboard/customer/bookings"
        />
        <StatCard
          title="Pending requests"
          value={formatNumber(stats.pendingBookings)}
          description="Waiting for the caterer to respond."
          icon={Clock}
          tone="warning"
          href="/dashboard/customer/bookings"
        />
        <StatCard
          title="Confirmed bookings"
          value={formatNumber(stats.confirmedBookings)}
          description="Bookings accepted by your caterer."
          icon={CalendarDays}
          tone="primary"
          href="/dashboard/customer/bookings"
        />
        <StatCard
          title="Completed events"
          value={formatNumber(stats.completedBookings)}
          description="Events that have finished service."
          icon={CheckCircle2}
          tone="success"
          href="/dashboard/customer/bookings"
        />
        <StatCard
          title="Total amount paid"
          value={formatCurrency(stats.totalPaid)}
          description="Verified payments across your bookings."
          icon={Wallet}
          tone="success"
          href="/dashboard/customer/payments"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Booking activity
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Booking requests created over the last six months.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <CalendarCheck className="size-3.5" aria-hidden="true" />
              {formatNumber(stats.totalBookings)} total request
              {stats.totalBookings === 1 ? "" : "s"}
            </span>
          </div>

          {bookings.length === 0 ? (
            <ChartEmptyState message="No booking activity yet. Your monthly catering requests will appear here once you send your first booking." />
          ) : (
            <div className="mt-5 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyBookings}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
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
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={44}
                    tick={{ fill: "#6b5a4e", fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(178, 58, 22, 0.06)" }}
                    contentStyle={tooltipStyle}
                    formatter={(value) => [
                      `${formatNumber(Number(value))} booking request${Number(value) === 1 ? "" : "s"}`,
                      "Activity",
                    ]}
                    labelFormatter={(label, payload) => {
                      const point = payload?.[0]?.payload as
                        | MonthlyBookingPoint
                        | undefined;
                      return point?.fullLabel ?? String(label);
                    }}
                  />
                  <Bar
                    dataKey="bookings"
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
              Every request on your account by its current workflow status.
            </p>
          </div>

          <BookingStatusMixChart
            data={statusData}
            emptyMessage="No booking status data yet. Your requests will be grouped here once you create a booking."
          />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Upcoming events
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Confirmed bookings sorted by event date.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/customer/bookings">View all</Link>
            </Button>
          </div>

          {activeEvents.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-border bg-background/60 p-5 text-sm text-muted-foreground">
              No confirmed upcoming events yet. Pending requests will appear
              here once a caterer accepts them.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {activeEvents.slice(0, 3).map((booking) => (
                <li key={booking._id}>
                  <Link
                    href={`/dashboard/customer/bookings/${booking._id}`}
                    className="group block rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/25 hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {booking.packageSnapshot?.name ?? "Catering package"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(booking.eventDate)} &middot;{" "}
                          {formatNumber(booking.guestCount)} guests
                        </p>
                      </div>
                      <StatusBadge
                        status={booking.status}
                        className="shrink-0"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Recent bookings
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Your latest requests and their current booking and payment
                status.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/customer/bookings">
                View all bookings
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {recentBookings.length === 0 ? (
            <div className="mt-4 flex flex-col items-start gap-4 rounded-xl border border-dashed border-border bg-background/60 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <PackageOpen className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">
                    You haven&apos;t booked a caterer yet
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Explore curated menus, compare per-person pricing, and send
                    your first booking request.
                  </p>
                </div>
              </div>
              <Button asChild>
                <Link href="/dashboard/customer/packages">
                  Browse packages
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-background/40">
              {recentBookings.map((booking) => (
                <li key={booking._id}>
                  <Link
                    href={`/dashboard/customer/bookings/${booking._id}`}
                    className="group flex flex-col gap-3 p-4 transition-colors hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {booking.packageSnapshot?.name ?? "Catering package"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {booking.eventType} &middot;{" "}
                        {formatDate(booking.eventDate)} &middot;{" "}
                        {formatNumber(booking.guestCount)} guests &middot;{" "}
                        {formatCurrency(booking.totalAmount)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <StatusBadge status={booking.status} />
                      <StatusBadge
                        status={booking.paymentStatus}
                        kind="payment"
                      />
                      <ArrowUpRight
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
