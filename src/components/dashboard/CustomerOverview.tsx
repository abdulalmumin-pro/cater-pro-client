"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  PackageOpen,
} from "lucide-react";
import { BookingListItem } from "@/components/dashboard/BookingListItem";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";

const ACTIVE_EVENT_STATUSES = new Set(["Confirmed", "Preparation", "In Progress"]);

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading overview" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function CustomerOverview() {
  const { state, refresh } = useBookings("customer");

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
          title="We couldn't load your bookings"
          description={state.message}
          onRetry={refresh}
        />
      </div>
    );
  }

  const { bookings } = state;
  const pendingCount = bookings.filter(
    (booking) => booking.status === "Pending",
  ).length;
  const activeEvents = bookings
    .filter((booking) => ACTIVE_EVENT_STATUSES.has(booking.status))
    .sort(
      (a, b) =>
        new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
    );
  const completedCount = bookings.filter(
    (booking) => booking.status === "Completed",
  ).length;
  const recentBookings = [...bookings]
    .sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {header}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total bookings"
          value={formatNumber(bookings.length)}
          description="All catering requests on your account."
          icon={CalendarCheck}
          href="/dashboard/customer/bookings"
        />
        <StatCard
          title="Pending requests"
          value={formatNumber(pendingCount)}
          description="Waiting for the caterer to respond."
          icon={Clock}
          tone="warning"
          href="/dashboard/customer/bookings"
        />
        <StatCard
          title="Upcoming events"
          value={formatNumber(activeEvents.length)}
          description="Confirmed events currently being planned."
          icon={CalendarDays}
          tone="primary"
        />
        <StatCard
          title="Completed events"
          value={formatNumber(completedCount)}
          description="Events that have finished service."
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={<PackageOpen className="size-6" aria-hidden="true" />}
          title="You haven't booked a caterer yet"
          description="Explore curated menus, compare per-person pricing, and send your first booking request."
          action={
            <Button asChild>
              <Link href="/dashboard/customer/packages">
                Browse packages
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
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
              <div className="mt-4 space-y-3">
                {activeEvents.slice(0, 3).map((booking) => (
                  <BookingListItem
                    key={booking._id}
                    booking={booking}
                    href={`/dashboard/customer/bookings/${booking._id}`}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-semibold text-foreground">
                  Recent booking activity
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your latest requests and their current status.
                </p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/customer/bookings">View all</Link>
              </Button>
            </div>

            <ul className="mt-4 space-y-3">
              {recentBookings.map((booking) => (
                <li key={booking._id}>
                  <Link
                    href={`/dashboard/customer/bookings/${booking._id}`}
                    className="group flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/25 hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {booking.packageSnapshot?.name ?? "Catering package"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {booking.eventType} &middot; {formatDate(booking.eventDate)}
                        &nbsp;&middot; {formatCurrency(booking.totalAmount)}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} className="self-start sm:self-center" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
