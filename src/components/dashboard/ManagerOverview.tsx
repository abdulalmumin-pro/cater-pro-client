"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Package,
} from "lucide-react";
import { BookingListItem } from "@/components/dashboard/BookingListItem";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { api } from "@/lib/api";
import { extractApiList } from "@/lib/data";
import { normalizePackage } from "@/lib/normalizers";
import type { Package as CateringPackage } from "@/types";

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

export function ManagerOverview() {
  const { state, refresh } = useBookings("manager");
  const [packages, setPackages] = useState<CateringPackage[] | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPackages() {
      try {
        const payload = await api.get<unknown>("/packages/mine", {
          cache: "no-store",
        });
        if (!active) return;
        const list = extractApiList(payload)
          .map((item, index) => normalizePackage(item, index))
          .filter((item): item is CateringPackage => item !== null);
        setPackages(list);
      } catch {
        if (active) setPackages([]);
      }
    }

    void loadPackages();
    return () => {
      active = false;
    };
  }, []);

  const header = (
    <DashboardPageHeader
      role="manager"
      title="Overview"
      description="Monitor booking requests, package performance, and upcoming events at a glance."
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
  const pendingBookings = bookings.filter(
    (booking) => booking.status === "Pending",
  );
  const upcomingEvents = bookings
    .filter((booking) => ACTIVE_EVENT_STATUSES.has(booking.status))
    .sort(
      (a, b) =>
        new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
    );
  const completedCount = bookings.filter(
    (booking) => booking.status === "Completed",
  ).length;

  return (
    <div className="space-y-6">
      {header}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pending requests"
          value={String(pendingBookings.length)}
          description={`${bookings.length} total booking request${bookings.length === 1 ? "" : "s"}.`}
          icon={Clock}
          tone="warning"
          href="/dashboard/manager/bookings"
        />
        <StatCard
          title="My packages"
          value={packages === null ? "—" : String(packages.length)}
          description="Packages currently managed by your kitchen."
          icon={Package}
          href="/dashboard/manager/packages"
        />
        <StatCard
          title="Upcoming events"
          value={String(upcomingEvents.length)}
          description="Confirmed events in preparation or progress."
          icon={CalendarDays}
          href="/dashboard/manager/events"
        />
        <StatCard
          title="Completed events"
          value={String(completedCount)}
          description="Events finished and awaiting or settled payment."
          icon={CheckCircle2}
          tone="success"
          href="/dashboard/manager/events"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Booking requests needing attention
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pending requests wait for your acceptance or rejection.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/manager/bookings">Review all</Link>
            </Button>
          </div>

          {pendingBookings.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-background/60 p-5 text-sm text-muted-foreground">
              You&apos;re all caught up. New booking requests will appear here.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {pendingBookings.slice(0, 3).map((booking) => (
                <BookingListItem
                  key={booking._id}
                  booking={booking}
                  showPayment={false}
                />
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Upcoming events
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Confirmed events sorted by the nearest event date.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/manager/events">Manage events</Link>
            </Button>
          </div>

          {upcomingEvents.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-background/60 p-5 text-sm text-muted-foreground">
              No upcoming events yet. Accept a booking request to start
              planning an event.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {upcomingEvents.slice(0, 3).map((booking) => (
                <BookingListItem
                  key={booking._id}
                  booking={booking}
                  showPayment={false}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {bookings.length === 0 && (
        <EmptyState
          icon={<CalendarDays className="size-6" aria-hidden="true" />}
          title="No booking requests yet"
          description="Publish active, complete packages so customers can find your menus and send booking requests."
          action={
            <Button asChild>
              <Link href="/dashboard/manager/packages/new">
                Create your first package
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
