"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { BookingListItem } from "@/components/dashboard/BookingListItem";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/data";
import { BOOKING_STATUSES, type Booking, type BookingStatus } from "@/types";

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-44";

type StatusFilter = "All" | BookingStatus;

function BookingsSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading bookings" aria-busy="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-44 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function CustomerBookings() {
  const { state, refresh } = useBookings("customer");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const filteredBookings = useMemo(() => {
    if (state.status !== "success") return [];

    return state.bookings.filter((booking) => {
      const matchesStatus =
        statusFilter === "All" || booking.status === statusFilter;
      if (!matchesStatus) return false;
      if (!debouncedSearch) return true;

      const haystack = [
        booking.packageSnapshot?.name ?? "",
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

  const hasFilters = search.trim() !== "" || statusFilter !== "All";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
  }

  async function handleCancelBooking() {
    if (!cancelTarget) return;

    try {
      await api.patch(
        `/bookings/${encodeURIComponent(cancelTarget._id)}/cancel`,
      );
      toast.success("Booking request cancelled.", {
        description:
          "The caterer will no longer see this request in their pending queue.",
      });
      setCancelTarget(null);
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to cancel this booking. Please try again.",
        ),
      );
      setCancelTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="customer"
        title="My Bookings"
        description="Track every catering request, review event details, and stay up to date on confirmation status."
        action={
          <Button asChild size="sm">
            <Link href="/dashboard/customer/packages">
              Browse packages
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <label htmlFor="customer-bookings-search" className="sr-only">
              Search bookings
            </label>
            <input
              id="customer-bookings-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search package, venue, or event type..."
              className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
            />
          </div>

          <div>
            <label htmlFor="customer-bookings-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="customer-bookings-status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className={selectClass}
            >
              <option value="All">All statuses</option>
              {BOOKING_STATUSES.map((status) => (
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
              ? `${filteredBookings.length} of ${state.bookings.length} booking${state.bookings.length === 1 ? "" : "s"} shown`
              : "Loading your bookings..."}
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

      {state.status === "loading" && <BookingsSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load your bookings"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && state.bookings.length === 0 && (
        <EmptyState
          icon={<CalendarCheck className="size-6" aria-hidden="true" />}
          title="No bookings yet"
          description="Browse catering packages and send your first booking request to see it here."
          action={
            <Button asChild>
              <Link href="/dashboard/customer/packages">
                Browse packages
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      )}

      {state.status === "success" &&
        state.bookings.length > 0 &&
        filteredBookings.length === 0 && (
          <EmptyState
            icon={<Search className="size-6" aria-hidden="true" />}
            title="No bookings match your filters"
            description="Try a different search term or status filter to see more bookings."
            action={
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        )}

      {state.status === "success" && filteredBookings.length > 0 && (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <BookingListItem
              key={booking._id}
              booking={booking}
              href={`/dashboard/customer/bookings/${booking._id}`}
              actions={
                booking.status === "Pending" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setCancelTarget(booking)}
                  >
                    <XCircle aria-hidden="true" />
                    Cancel request
                  </Button>
                ) : undefined
              }
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        title="Cancel this booking request?"
        description={
          cancelTarget
            ? `This will cancel your pending request for ${cancelTarget.packageSnapshot?.name ?? "this package"}. Only bookings that are still Pending can be cancelled.`
            : ""
        }
        confirmLabel="Cancel request"
        cancelLabel="Keep booking"
        confirmVariant="destructive"
        onConfirm={handleCancelBooking}
      />
    </div>
  );
}
