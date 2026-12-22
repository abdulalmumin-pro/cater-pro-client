"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Clock,
  Package,
  UtensilsCrossed,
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
import { Button } from "@/components/ui/button";
import { useManagerStats } from "@/hooks/useStats";
import { api } from "@/lib/api";
import { extractApiList, getApiErrorMessage } from "@/lib/data";
import { formatCurrency, formatNumber } from "@/lib/format";
import { normalizeCategory, normalizePackage } from "@/lib/normalizers";
import type { Category, Package as CateringPackage } from "@/types";

type ReferenceState =
  | { status: "loading" }
  | {
      status: "success";
      packages: CateringPackage[];
      categories: Category[];
    }
  | { status: "error"; message: string };

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading overview" aria-busy="true">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

export function ManagerOverview() {
  const { state: statsState, refresh: refreshStats } = useManagerStats();
  const [referenceState, setReferenceState] = useState<ReferenceState>({
    status: "loading",
  });
  const [referenceAttempt, setReferenceAttempt] = useState(0);

  const refresh = useCallback(() => {
    setReferenceState({ status: "loading" });
    refreshStats();
    setReferenceAttempt((current) => current + 1);
  }, [refreshStats]);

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

  const isLoading =
    statsState.status === "loading" || referenceState.status === "loading";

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

  if (isLoading) {
    return (
      <div className="space-y-6">
        {header}
        <OverviewSkeleton />
      </div>
    );
  }

  if (statsState.status === "error" || referenceState.status === "error") {
    const errorMessage =
      statsState.status === "error"
        ? statsState.message
        : referenceState.status === "error"
          ? referenceState.message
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

  const stats = statsState.stats;
  const packages =
    referenceState.status === "success" ? referenceState.packages : [];
  const categories =
    referenceState.status === "success" ? referenceState.categories : [];

  const categoryNames = new Map(
    categories.map((category) => [category._id, category.name]),
  );
  const packageById = new Map(packages.map((pkg) => [pkg._id, pkg]));

  const statusData = stats.bookingStatusDistribution
    .filter((entry) => entry.count > 0)
    .map((entry) => ({
      name: entry.status,
      value: entry.count,
      color: STATUS_COLORS[entry.status],
    }));

  const popularPackages = stats.topPackages.map((topPackage, index) => {
    const pkg = packageById.get(topPackage.packageId);
    const categoryId = pkg?.categoryId ?? "";
    return {
      key: topPackage.packageId || `${topPackage.name}-${index}`,
      name: pkg?.name ?? topPackage.name,
      image: pkg?.image,
      categoryName: categoryNames.get(categoryId) ?? "Uncategorized",
      pricePerPerson: pkg?.pricePerPerson,
      bookings: topPackage.bookings,
      revenue: topPackage.revenue,
    };
  });

  const activePackages = packages.filter(
    (pkg) => pkg.isActive && !pkg.isDeleted,
  ).length;

  return (
    <div className="space-y-6">
      {header}

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total packages"
          value={formatNumber(stats.totalPackages)}
          description={`${formatNumber(activePackages)} active and visible to customers.`}
          icon={Package}
          href="/dashboard/manager/packages"
        />
        <StatCard
          title="Booking requests"
          value={formatNumber(stats.totalBookings)}
          description={`${formatNumber(stats.totalRequests)} pending request${stats.totalRequests === 1 ? "" : "s"} awaiting your response.`}
          icon={Clock}
          tone="warning"
          href="/dashboard/manager/bookings"
        />
        <StatCard
          title="Confirmed bookings"
          value={formatNumber(stats.confirmedBookings)}
          description="Accepted bookings getting ready for service."
          icon={CalendarDays}
          href="/dashboard/manager/events"
        />
        <StatCard
          title="Completed events"
          value={formatNumber(stats.completedBookings)}
          description="Finished events on your calendar."
          icon={CalendarCheck}
          tone="success"
          href="/dashboard/manager/events"
        />
        <StatCard
          title="Total revenue received"
          value={formatCurrency(stats.totalRevenue)}
          description={`${formatNumber(stats.successfulTransactions)} successful payment transaction${stats.successfulTransactions === 1 ? "" : "s"}.`}
          icon={Wallet}
          tone="success"
          href="/dashboard/manager/payments"
        />
        <StatCard
          title="Completed events awaiting payment"
          value={formatNumber(stats.awaitingPayment.count)}
          description={`${formatCurrency(stats.awaitingPayment.totalAmount)} outstanding from completed events.`}
          icon={Wallet}
          tone="warning"
          href="/dashboard/manager/payments"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Monthly revenue
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Paid revenue by payment month over the last 12 months.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
              <Wallet className="size-3.5" aria-hidden="true" />
              {formatCurrency(stats.totalRevenue)} received
            </span>
          </div>

          {stats.totalBookings === 0 ? (
            <ChartEmptyState message="No booking activity yet. Monthly revenue will appear once customers book and pay for your packages." />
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
              Every booking request by its current workflow status.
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
        actionHref="/dashboard/manager/payments"
        description="Completed events that are still waiting for a verified full payment."
        emptyMessage="No completed events are awaiting payment right now."
      />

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
          <div
            role="region"
            aria-label="Top packages performance"
            tabIndex={0}
            className="relative mt-4 overflow-x-auto rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
          >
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
                  <th
                    scope="col"
                    className="py-2.5 pr-4 text-right font-semibold"
                  >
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
                              : "Per-person price unavailable"}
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
                      {formatCurrency(pkg.revenue)}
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
