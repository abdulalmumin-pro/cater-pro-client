"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  Search,
} from "lucide-react";
import { AdminBookingDetailsDialog } from "@/components/dashboard/AdminBookingDetailsDialog";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/useDebounce";
import { adminApi } from "@/lib/admin-api";
import { getApiErrorMessage } from "@/lib/data";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import {
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  type BookingStatus,
  type PaymentStatus,
} from "@/types";
import type { AdminBooking } from "@/types/admin";

type BookingsState =
  | { status: "loading" }
  | { status: "success"; bookings: AdminBooking[] }
  | { status: "error"; message: string };

type StatusFilter = "All" | BookingStatus;
type PaymentFilter = "All" | PaymentStatus;

const ACTIVE_STATUSES = new Set<BookingStatus>([
  "Confirmed",
  "Preparation",
  "In Progress",
]);

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25";

function toDateInputValue(value: string | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function BookingsSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading bookings" aria-busy="true">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

export function AdminBookings() {
  const [state, setState] = useState<BookingsState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("All");
  const [managerFilter, setManagerFilter] = useState("All");
  const [eventDateFilter, setEventDateFilter] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<AdminBooking | null>(
    null,
  );
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadBookings() {
      setState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminBooking[];
        }>("/bookings");
        if (!active) return;
        setState({ status: "success", bookings: response.data });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load bookings. Please try again.",
          ),
        });
      }
    }

    void loadBookings();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const bookings = useMemo(
    () => (state.status === "success" ? state.bookings : []),
    [state],
  );

  const managerOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const booking of bookings) {
      if (!booking.managerId) continue;
      if (!map.has(booking.managerId)) {
        map.set(
          booking.managerId,
          booking.managerBusinessName ||
            booking.managerName ||
            booking.managerId,
        );
      }
    }
    return Array.from(map.entries())
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [bookings]);

  const summary = useMemo(
    () => ({
      total: bookings.length,
      pending: bookings.filter((booking) => booking.status === "Pending")
        .length,
      active: bookings.filter((booking) =>
        ACTIVE_STATUSES.has(booking.status),
      ).length,
      completed: bookings.filter((booking) => booking.status === "Completed")
        .length,
      value: bookings
        .filter(
          (booking) =>
            booking.status !== "Cancelled" && booking.status !== "Rejected",
        )
        .reduce((total, booking) => total + booking.totalAmount, 0),
    }),
    [bookings],
  );

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      if (statusFilter !== "All" && booking.status !== statusFilter) {
        return false;
      }
      if (
        paymentFilter !== "All" &&
        booking.paymentStatus !== paymentFilter
      ) {
        return false;
      }
      if (managerFilter !== "All" && booking.managerId !== managerFilter) {
        return false;
      }
      if (
        eventDateFilter &&
        toDateInputValue(booking.eventDate) !== eventDateFilter
      ) {
        return false;
      }
      if (!debouncedSearch) return true;

      const haystack = [
        booking._id,
        booking.eventType,
        booking.location,
        booking.status,
        booking.paymentStatus,
        booking.packageSnapshot?.name ?? "",
        booking.packageName ?? "",
        booking.customerName ?? "",
        booking.customerEmail ?? "",
        booking.customerId,
        booking.managerName ?? "",
        booking.managerBusinessName ?? "",
        booking.managerId,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(debouncedSearch);
    });
  }, [
    bookings,
    debouncedSearch,
    eventDateFilter,
    managerFilter,
    paymentFilter,
    statusFilter,
  ]);

  const hasFilters =
    search.trim() !== "" ||
    statusFilter !== "All" ||
    paymentFilter !== "All" ||
    managerFilter !== "All" ||
    eventDateFilter !== "";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
    setPaymentFilter("All");
    setManagerFilter("All");
    setEventDateFilter("");
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="All Bookings"
        description="Monitor booking activity, event details, and payment progress across every catering manager on the platform."
      />

      {state.status === "loading" && <BookingsSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load bookings"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && (
        <>
          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total bookings"
              value={formatNumber(summary.total)}
              description="All booking requests on CaterPro."
              icon={CalendarCheck}
            />
            <StatCard
              title="Pending requests"
              value={formatNumber(summary.pending)}
              description="Awaiting a manager decision."
              icon={Clock}
              tone="warning"
            />
            <StatCard
              title="Active events"
              value={formatNumber(summary.active)}
              description="Confirmed, in preparation, or in progress."
              icon={CalendarDays}
              tone="primary"
            />
            <StatCard
              title="Completed events"
              value={formatNumber(summary.completed)}
              description={`${formatCurrency(summary.value)} active booking value.`}
              icon={CheckCircle2}
              tone="success"
            />
          </div>

          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_repeat(4,minmax(0,11rem))]">
              <div className="relative sm:col-span-2 xl:col-span-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="admin-bookings-search" className="sr-only">
                  Search bookings
                </label>
                <input
                  id="admin-bookings-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by customer, manager, package, event type, or venue..."
                  className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
                />
              </div>

              <div>
                <label htmlFor="admin-bookings-status" className="sr-only">
                  Filter by booking status
                </label>
                <select
                  id="admin-bookings-status"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={selectClass}
                >
                  <option value="All">All booking statuses</option>
                  {BOOKING_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="admin-bookings-payment" className="sr-only">
                  Filter by payment status
                </label>
                <select
                  id="admin-bookings-payment"
                  value={paymentFilter}
                  onChange={(event) =>
                    setPaymentFilter(event.target.value as PaymentFilter)
                  }
                  className={selectClass}
                >
                  <option value="All">All payment statuses</option>
                  {PAYMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="admin-bookings-manager" className="sr-only">
                  Filter by manager
                </label>
                <select
                  id="admin-bookings-manager"
                  value={managerFilter}
                  onChange={(event) => setManagerFilter(event.target.value)}
                  className={selectClass}
                >
                  <option value="All">All managers</option>
                  {managerOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="admin-bookings-date" className="sr-only">
                  Filter by event date
                </label>
                <input
                  id="admin-bookings-date"
                  type="date"
                  value={eventDateFilter}
                  onChange={(event) => setEventDateFilter(event.target.value)}
                  aria-label="Filter by event date"
                  className={selectClass}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <p className="text-xs text-muted-foreground">
                {filteredBookings.length} of {bookings.length} booking
                {bookings.length === 1 ? "" : "s"} shown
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

          {bookings.length === 0 && (
            <EmptyState
              icon={<CalendarCheck className="size-6" aria-hidden="true" />}
              title="No bookings yet"
              description="Once customers request catering packages, every booking will appear here for monitoring."
            />
          )}

          {bookings.length > 0 && filteredBookings.length === 0 && (
            <EmptyState
              icon={<Search className="size-6" aria-hidden="true" />}
              title="No bookings match your filters"
              description="Try a different search term, status, payment status, manager, or event date."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearFilters}
                >
                  Clear filters
                </Button>
              }
            />
          )}

          {filteredBookings.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <div
                role="region"
                aria-label="All bookings"
                tabIndex={0}
                className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
              >
                <table className="w-full min-w-[1120px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                      <th scope="col" className="py-3 pr-4 pl-5 font-semibold">
                        Booking
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Customer
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Manager
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Event
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-semibold"
                      >
                        Amount
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Payment
                      </th>
                      <th
                        scope="col"
                        className="py-3 pr-5 pl-4 text-right font-semibold"
                      >
                        Details
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredBookings.map((booking) => (
                      <tr
                        key={booking._id}
                        className="align-middle transition-colors hover:bg-background/40"
                      >
                        <td className="py-4 pr-4 pl-5">
                          <div className="min-w-0 max-w-[240px]">
                            <p className="truncate font-semibold text-foreground">
                              {booking.eventType}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {booking.packageSnapshot?.name ??
                                booking.packageName ??
                                "Catering package"}
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                              #{booking._id.slice(-8).toUpperCase()}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="max-w-[170px] truncate text-foreground">
                            {booking.customerName || "Customer"}
                          </p>
                          <p className="mt-0.5 max-w-[170px] truncate text-xs text-muted-foreground">
                            {booking.customerEmail || booking.customerId}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="max-w-[170px] truncate text-foreground">
                            {booking.managerBusinessName ||
                              booking.managerName ||
                              "Unassigned"}
                          </p>
                          {booking.managerBusinessName &&
                            booking.managerName && (
                              <p className="mt-0.5 max-w-[170px] truncate text-xs text-muted-foreground">
                                {booking.managerName}
                              </p>
                            )}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <p className="inline-flex items-center gap-1.5 text-foreground">
                            <CalendarDays
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            {formatDate(booking.eventDate)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {formatNumber(booking.guestCount)} guest
                            {booking.guestCount === 1 ? "" : "s"}
                            {booking.location ? ` · ${booking.location}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                          {formatCurrency(booking.totalAmount)}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={booking.status} />
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge
                            status={booking.paymentStatus}
                            kind="payment"
                          />
                        </td>
                        <td className="py-4 pr-5 pl-4 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`View booking details for ${booking.eventType}`}
                            onClick={() => setSelectedBooking(booking)}
                          >
                            <Eye aria-hidden="true" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      <AdminBookingDetailsDialog
        open={Boolean(selectedBooking)}
        onOpenChange={(open) => {
          if (!open) setSelectedBooking(null);
        }}
        booking={selectedBooking}
        title="Booking details"
      />
    </div>
  );
}
