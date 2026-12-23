"use client";

import { useMemo, useState } from "react";
import {
  CalendarCheck,
  Check,
  RotateCcw,
  Search,
  X,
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
import { formatDate } from "@/lib/format";
import { BOOKING_STATUSES, type Booking, type BookingStatus } from "@/types";

type StatusFilter = "All" | BookingStatus;

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-44";

function BookingsSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading bookings" aria-busy="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-44 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function ManagerBookings() {
  const { state, refresh } = useBookings("manager");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [acceptTarget, setAcceptTarget] = useState<Booking | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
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

  const pendingCount =
    state.status === "success"
      ? state.bookings.filter((booking) => booking.status === "Pending").length
      : 0;
  const hasFilters = search.trim() !== "" || statusFilter !== "All";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
  }

  async function handleAccept() {
    if (!acceptTarget) return;

    try {
      await api.patch(
        `/manager/bookings/${encodeURIComponent(acceptTarget._id)}/accept`,
      );
      toast.success("Booking request accepted.", {
        description: `The event is now Confirmed. You can track it from Events.`,
      });
      setAcceptTarget(null);
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to accept this booking request. Please try again.",
        ),
      );
      setAcceptTarget(null);
    }
  }

  async function handleReject() {
    if (!rejectTarget) return;

    try {
      await api.patch(
        `/manager/bookings/${encodeURIComponent(rejectTarget._id)}/reject`,
      );
      toast.success("Booking request rejected.", {
        description: "The customer will see the updated status in their dashboard.",
      });
      setRejectTarget(null);
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to reject this booking request. Please try again.",
        ),
      );
      setRejectTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="manager"
        title="Bookings"
        description="Review incoming booking requests, accept the events you can cater, and decline the ones you cannot."
      />

      <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <label htmlFor="manager-bookings-search" className="sr-only">
              Search bookings
            </label>
            <input
              id="manager-bookings-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search package, venue, or event type..."
              className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
            />
          </div>

          <div>
            <label htmlFor="manager-bookings-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="manager-bookings-status"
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
              ? `${filteredBookings.length} of ${state.bookings.length} booking${state.bookings.length === 1 ? "" : "s"} shown · ${pendingCount} pending`
              : "Loading bookings..."}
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
          title="No booking requests yet"
          description="When customers book one of your active packages, their requests will appear here for you to accept or reject."
        />
      )}

      {state.status === "success" &&
        state.bookings.length > 0 &&
        filteredBookings.length === 0 && (
          <EmptyState
            icon={<Search className="size-6" aria-hidden="true" />}
            title="No bookings match your filters"
            description="Try a different search term or status filter to see more requests."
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
              showPayment={false}
              showCustomer
              actions={
                booking.status === "Pending" ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setAcceptTarget(booking)}
                    >
                      <Check aria-hidden="true" />
                      Accept
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setRejectTarget(booking)}
                    >
                      <X aria-hidden="true" />
                      Reject
                    </Button>
                  </>
                ) : undefined
              }
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(acceptTarget)}
        onOpenChange={(open) => {
          if (!open) setAcceptTarget(null);
        }}
        title="Accept this booking request?"
        description={
          acceptTarget
            ? `This will accept the ${acceptTarget.eventType} request for ${acceptTarget.packageSnapshot?.name ?? "your package"} on ${formatDate(acceptTarget.eventDate)}. The customer will see the Confirmed status and the event will move to your Events page.`
            : ""
        }
        confirmLabel="Accept request"
        cancelLabel="Not now"
        onConfirm={handleAccept}
      />

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
        title="Reject this booking request?"
        description={
          rejectTarget
            ? `This will reject the ${rejectTarget.eventType} request for ${rejectTarget.packageSnapshot?.name ?? "your package"} on ${formatDate(rejectTarget.eventDate)}. The customer will see the Rejected status and this action cannot be undone.`
            : ""
        }
        confirmLabel="Reject request"
        cancelLabel="Keep request"
        confirmVariant="destructive"
        onConfirm={handleReject}
      />
    </div>
  );
}
