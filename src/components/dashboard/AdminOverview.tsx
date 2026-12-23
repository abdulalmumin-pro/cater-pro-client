"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Package,
  ReceiptText,
  Tags,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { AwaitingPaymentList } from "@/components/dashboard/AwaitingPaymentList";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { BookingStatusMixChart } from "@/components/dashboard/charts/BookingStatusMixChart";
import { ChartEmptyState } from "@/components/dashboard/charts/ChartEmptyState";
import { MonthlyRevenueChart } from "@/components/dashboard/charts/MonthlyRevenueChart";
import { STATUS_COLORS } from "@/components/dashboard/charts/chart-utils";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAdminStats } from "@/hooks/useStats";
import { adminApi } from "@/lib/admin-api";
import { getApiErrorMessage } from "@/lib/data";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { BookingStatus } from "@/types";
import type { AdminBooking } from "@/types/admin";
import type { AdminStats } from "@/types/stats";

type RecentBookingsState =
  | { status: "loading" }
  | { status: "success"; bookings: AdminBooking[] }
  | { status: "error"; message: string };

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  "Confirmed",
  "Preparation",
  "In Progress",
];

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading overview" aria-busy="true">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 7 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function buildStatCards(
  stats: AdminStats,
  pendingBookings: number,
  activeBookings: number,
) {
  return [
    {
      title: "Revenue received",
      value: formatCurrency(stats.totalRevenue),
      description: "Verified paid payments across all managers.",
      icon: Wallet,
      tone: "success" as const,
      href: "/dashboard/admin/transactions",
    },
    {
      title: "Total bookings",
      value: formatNumber(stats.totalBookings),
      description: `${formatNumber(pendingBookings)} pending · ${formatNumber(activeBookings)} active.`,
      icon: CalendarCheck,
      tone: "primary" as const,
      href: "/dashboard/admin/bookings",
    },
    {
      title: "Completed events",
      value: formatNumber(stats.completedEvents),
      description: "Bookings where catering service has finished.",
      icon: CheckCircle2,
      tone: "success" as const,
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
      description: "Catering manager accounts across the platform.",
      icon: UserCog,
      tone: "primary" as const,
      href: "/dashboard/admin/managers",
    },
    {
      title: "Packages",
      value: formatNumber(stats.totalPackages),
      description: "Packages stored across all managers.",
      icon: Package,
      tone: "success" as const,
      href: "/dashboard/admin/packages",
    },
    {
      title: "Awaiting payment",
      value: formatNumber(stats.awaitingPayment.count),
      description: `${formatCurrency(stats.awaitingPayment.totalAmount)} outstanding from completed bookings.`,
      icon: Clock,
      tone: "warning" as const,
      href: "/dashboard/admin/transactions",
    },
  ];
}

export function AdminOverview() {
  const { state: statsState, refresh: refreshStats } = useAdminStats();
  const [recentState, setRecentState] = useState<RecentBookingsState>({
    status: "loading",
  });
  const [recentAttempt, setRecentAttempt] = useState(0);

  const refresh = useCallback(() => {
    refreshStats();
    setRecentAttempt((current) => current + 1);
  }, [refreshStats]);

  useEffect(() => {
    let active = true;

    async function loadRecentBookings() {
      setRecentState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminBooking[];
        }>("/bookings");
        if (!active) return;
        setRecentState({
          status: "success",
          bookings: response.data.slice(0, 5),
        });
      } catch (error) {
        if (!active) return;
        setRecentState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load recent bookings. Please try again.",
          ),
        });
      }
    }

    void loadRecentBookings();

    return () => {
      active = false;
    };
  }, [recentAttempt]);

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

  if (
    statsState.status === "loading" ||
    recentState.status === "loading"
  ) {
    return (
      <div className="space-y-6">
        {header}
        <OverviewSkeleton />
      </div>
    );
  }

  if (statsState.status === "error" || recentState.status === "error") {
    const errorMessage =
      statsState.status === "error"
        ? statsState.message
        : recentState.status === "error"
          ? recentState.message
          : "";
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title="We couldn't load the platform overview"
          description={errorMessage}
          onRetry={refresh}
        />
      </div>
    );
  }

  const stats = statsState.stats;
  const recentBookings = recentState.bookings;
  const statusCounts = new Map(
    stats.bookingStatusDistribution.map((entry) => [
      entry.status,
      entry.count,
    ]),
  );
  const pendingBookings = statusCounts.get("Pending") ?? 0;
  const activeBookings = ACTIVE_BOOKING_STATUSES.reduce(
    (total, status) => total + (statusCounts.get(status) ?? 0),
    0,
  );
  const statusData = stats.bookingStatusDistribution
    .filter((entry) => entry.count > 0)
    .map((entry) => ({
      name: entry.status,
      value: entry.count,
      color: STATUS_COLORS[entry.status],
    }));
  const cards = buildStatCards(stats, pendingBookings, activeBookings);
  const topPackages = stats.topPackages;

  return (
    <div className="space-y-6">
      {header}

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Monthly revenue
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Paid payment revenue across the platform over the last 12
                months.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
              <Wallet className="size-3.5" aria-hidden="true" />
              {formatCurrency(stats.totalRevenue)} received
            </span>
          </div>

          {stats.totalBookings === 0 ? (
            <ChartEmptyState message="No booking activity yet. Monthly revenue will appear once customers start booking and paying for packages." />
          ) : (
            <MonthlyRevenueChart data={stats.monthlyRevenue} />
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

          <BookingStatusMixChart
            data={statusData}
            emptyMessage="No booking status data yet. Incoming requests will be grouped here."
          />
        </section>
      </div>

      <AwaitingPaymentList
        summary={stats.awaitingPayment}
        actionHref="/dashboard/admin/transactions"
        actionLabel="View transactions"
        description="Completed bookings across the platform whose full payment has not been confirmed yet."
        emptyMessage="No completed bookings are awaiting payment right now."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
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
                      {booking.eventType} &middot;{" "}
                      {booking.packageSnapshot?.name ??
                        booking.packageName ??
                        "Catering package"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {booking.customerName || "Customer"} &middot;{" "}
                      {formatDate(booking.eventDate)} &middot;{" "}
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
                  key={pkg.packageId || `${pkg.name}-${index}`}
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
                        {pkg.bookings === 1 ? "" : "s"} &middot;{" "}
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
