"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { BookingListItem } from "@/components/dashboard/BookingListItem";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/data";
import type { Booking, BookingStatus } from "@/types";

const EVENT_STATUSES = [
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
] as const;

type EventStatus = (typeof EVENT_STATUSES)[number];
type EventStatusFilter = "All" | EventStatus;
type ProgressStatus = "Preparation" | "In Progress" | "Completed";

const NEXT_STATUS: Partial<Record<EventStatus, ProgressStatus>> = {
  Confirmed: "Preparation",
  Preparation: "In Progress",
  "In Progress": "Completed",
};

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-48";

function EventsSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading events" aria-busy="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-44 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function isEventStatus(status: BookingStatus): status is EventStatus {
  return (EVENT_STATUSES as readonly string[]).includes(status);
}

export function ManagerEvents() {
  const { state, refresh } = useBookings("manager-events");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EventStatusFilter>("All");
  const [progressingId, setProgressingId] = useState<string | null>(null);
  const [completeTarget, setCompleteTarget] = useState<Booking | null>(null);
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const filteredEvents = useMemo(() => {
    if (state.status !== "success") return [];

    return state.bookings.filter((booking) => {
      const matchesStatus =
        statusFilter === "All" || booking.status === statusFilter;
      if (!matchesStatus) return false;
      if (!debouncedSearch) return true;

      const haystack = [
        booking.packageSnapshot?.name ?? "",
        booking.customerName ?? "",
        booking.customerEmail ?? "",
        booking.eventType,
        booking.location,
        booking.status,
        booking.paymentStatus,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(debouncedSearch);
    });
  }, [debouncedSearch, state, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<EventStatus, number> = {
      Confirmed: 0,
      Preparation: 0,
      "In Progress": 0,
      Completed: 0,
    };
    if (state.status !== "success") return counts;

    for (const booking of state.bookings) {
      if (isEventStatus(booking.status)) {
        counts[booking.status] += 1;
      }
    }
    return counts;
  }, [state]);

  const hasFilters = search.trim() !== "" || statusFilter !== "All";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
  }

  async function progressBooking(booking: Booking, status: ProgressStatus) {
    setProgressingId(booking._id);

    try {
      await api.patch(
        `/manager/events/${encodeURIComponent(booking._id)}/progress`,
        { status },
      );

      const message =
        status === "Preparation"
          ? "Preparation started."
          : status === "In Progress"
            ? "Event moved to In Progress."
            : "Event marked as Completed.";

      toast.success(message, {
        description:
          status === "Completed"
            ? "The booking is complete and full payment is now due from the customer."
            : `${booking.packageSnapshot?.name ?? "The event"} is now ${status}.`,
      });
      setCompleteTarget(null);
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to update this event's status. Please try again.",
        ),
      );
      setCompleteTarget(null);
    } finally {
      setProgressingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="manager"
        title="Events"
        description="Move confirmed events through preparation and service until each one is completed."
      />

      {state.status === "success" && state.bookings.length > 0 && (
        <div className="grid auto-rows-fr gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {EVENT_STATUSES.map((status) => (
            <div
              key={status}
              className="rounded-2xl border border-border bg-card px-4 py-3.5 shadow-xs"
            >
              <p className="text-xs font-medium text-muted-foreground">
                {status}
              </p>
              <p className="mt-1 font-heading text-2xl font-semibold text-foreground">
                {statusCounts[status]}
              </p>
            </div>
          ))}
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <label htmlFor="manager-events-search" className="sr-only">
              Search events
            </label>
            <input
              id="manager-events-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search package, venue, or event type..."
              className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
            />
          </div>

          <div>
            <label htmlFor="manager-events-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="manager-events-status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as EventStatusFilter)
              }
              className={selectClass}
            >
              <option value="All">All statuses</option>
              {EVENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
          <p className="text-xs text-muted-foreground">
            {state.status === "success"
              ? `${filteredEvents.length} of ${state.bookings.length} event${state.bookings.length === 1 ? "" : "s"} shown`
              : "Loading events..."}
          </p>
          {hasFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearFilters}
            >
              <RotateCcw aria-hidden="true" />
              Clear filters
            </Button>
          )}
        </div>
      </section>

      {state.status === "loading" && <EventsSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load your events"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && state.bookings.length === 0 && (
        <EmptyState
          icon={<CalendarDays className="size-6" aria-hidden="true" />}
          title="No confirmed events yet"
          description="Accept a pending booking request and it will appear here so you can start preparation and track progress."
        />
      )}

      {state.status === "success" &&
        state.bookings.length > 0 &&
        filteredEvents.length === 0 && (
          <EmptyState
            icon={<Search className="size-6" aria-hidden="true" />}
            title="No events match your filters"
            description="Try a different search term or status filter to see more events."
            action={
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        )}

      {state.status === "success" && filteredEvents.length > 0 && (
        <div className="space-y-4">
          {filteredEvents.map((booking) => {
            const eventStatus = isEventStatus(booking.status)
              ? booking.status
              : null;
            const nextStatus = eventStatus ? NEXT_STATUS[eventStatus] : undefined;
            const isProgressing = progressingId === booking._id;

            return (
              <BookingListItem
                key={booking._id}
                booking={booking}
                showCustomer
                actions={
                  eventStatus ? (
                    nextStatus ? (
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`event-status-${booking._id}`}
                          className="sr-only"
                        >
                          Update status for {booking.eventType}
                        </label>
                        <select
                          id={`event-status-${booking._id}`}
                          value={eventStatus}
                          disabled={progressingId !== null}
                          onChange={(event) => {
                            const value = event.target.value as EventStatus;
                            if (value === eventStatus) return;
                            if (value === "Completed") {
                              setCompleteTarget(booking);
                            } else {
                              void progressBooking(
                                booking,
                                value as ProgressStatus,
                              );
                            }
                          }}
                          className="h-9 rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <option value={eventStatus}>
                            {eventStatus} (current)
                          </option>
                          <option value={nextStatus}>
                            Move to {nextStatus}
                          </option>
                        </select>
                        {isProgressing && <Spinner size="sm" />}
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-muted-foreground">
                        Event completed
                      </p>
                    )
                  ) : undefined
                }
              />
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(completeTarget)}
        onOpenChange={(open) => {
          if (!open) setCompleteTarget(null);
        }}
        title="Mark this event as completed?"
        description={
          completeTarget
            ? `This finalizes ${completeTarget.packageSnapshot?.name ?? "the event"} for ${completeTarget.eventType}. Once completed, the full payment becomes due from the customer and the status cannot be changed.`
            : ""
        }
        confirmLabel="Mark completed"
        cancelLabel="Keep in progress"
        onConfirm={async () => {
          if (completeTarget) {
            await progressBooking(completeTarget, "Completed");
          }
        }}
      />
    </div>
  );
}
