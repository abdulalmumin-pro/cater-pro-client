"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  Eye,
  Info,
  ReceiptText,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { BookingListItem } from "@/components/dashboard/BookingListItem";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBookings } from "@/hooks/useBookings";
import { useDebounce } from "@/hooks/useDebounce";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { PAYMENT_STATUSES, type Booking, type PaymentStatus } from "@/types";

type PaymentFilter = "All" | PaymentStatus;

const AWAITING_PAYMENT_STATUSES = new Set<PaymentStatus>(["Unpaid", "Failed"]);

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-48";

const timestampFormat: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

function PaymentsSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading payments" aria-busy="true">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

function getEventTime(booking: Booking): number {
  const time = new Date(booking.eventDate).getTime();
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

export function ManagerPayments() {
  const { state, refresh } = useBookings("manager");
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("All");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const bookings = useMemo(
    () => (state.status === "success" ? state.bookings : []),
    [state],
  );

  const totals = useMemo(() => {
    const result = {
      paid: 0,
      pending: 0,
      awaiting: 0,
      refunded: 0,
      paidCount: 0,
      pendingCount: 0,
      awaitingCount: 0,
      refundedCount: 0,
    };

    for (const booking of bookings) {
      const amount = Number.isFinite(booking.totalAmount)
        ? booking.totalAmount
        : 0;

      switch (booking.paymentStatus) {
        case "Paid":
          result.paid += amount;
          result.paidCount += 1;
          break;
        case "Pending":
          result.pending += amount;
          result.pendingCount += 1;
          break;
        case "Refunded":
          result.refunded += amount;
          result.refundedCount += 1;
          break;
        case "Failed":
        case "Unpaid":
        default:
          result.awaiting += amount;
          result.awaitingCount += 1;
          break;
      }
    }

    return result;
  }, [bookings]);

  const awaitingBookings = useMemo(
    () =>
      bookings
        .filter((booking) =>
          AWAITING_PAYMENT_STATUSES.has(booking.paymentStatus),
        )
        .sort((a, b) => getEventTime(a) - getEventTime(b)),
    [bookings],
  );

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesPayment =
        paymentFilter === "All" || booking.paymentStatus === paymentFilter;
      if (!matchesPayment) return false;
      if (!debouncedSearch) return true;

      const haystack = [
        booking._id,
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
  }, [bookings, debouncedSearch, paymentFilter]);

  const hasFilters = search.trim() !== "" || paymentFilter !== "All";

  function clearFilters() {
    setSearch("");
    setPaymentFilter("All");
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="manager"
        title="Payments"
        description="Track received revenue, pending payments, and outstanding booking balances for your events."
      />

      {state.status === "loading" && <PaymentsSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load payment records"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && (
        <>
          <div className="flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm leading-relaxed text-muted-foreground">
            <Info
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p>
              Payment figures are derived from your booking records. Online
              payment processing is not connected to the server yet, so no
              payment can be initiated from this page. Full payment is due
              once a booking is marked Completed.
            </p>
          </div>

          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Received revenue"
              value={formatCurrency(totals.paid)}
              description={`${formatNumber(totals.paidCount)} paid booking${totals.paidCount === 1 ? "" : "s"}.`}
              icon={Wallet}
              tone="success"
            />
            <StatCard
              title="Pending payments"
              value={formatCurrency(totals.pending)}
              description={`${formatNumber(totals.pendingCount)} payment${totals.pendingCount === 1 ? "" : "s"} currently being processed.`}
              icon={ReceiptText}
              tone="warning"
            />
            <StatCard
              title="Awaiting payment"
              value={formatCurrency(totals.awaiting)}
              description={`${formatNumber(totals.awaitingCount)} unpaid or failed booking${totals.awaitingCount === 1 ? "" : "s"}.`}
              icon={Clock}
              tone="neutral"
            />
            <StatCard
              title="Refunded"
              value={formatCurrency(totals.refunded)}
              description={`${formatNumber(totals.refundedCount)} refunded booking${totals.refundedCount === 1 ? "" : "s"}.`}
              icon={RotateCcw}
              tone="primary"
            />
          </div>

          {bookings.length === 0 ? (
            <EmptyState
              icon={<Wallet className="size-6" aria-hidden="true" />}
              title="No payment records yet"
              description="Once customers book your packages, their booking amounts and payment status will appear here."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/dashboard/manager/bookings">
                    View booking requests
                  </Link>
                </Button>
              }
            />
          ) : (
            <>
              <section className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-semibold text-foreground">
                      Awaiting payment
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Bookings marked Unpaid or Failed that still need payment
                      collection.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-3 py-1 text-xs font-semibold text-warning">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {formatNumber(awaitingBookings.length)} booking
                    {awaitingBookings.length === 1 ? "" : "s"} ·{" "}
                    {formatCurrency(totals.awaiting)} outstanding
                  </span>
                </div>

                {awaitingBookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
                    No bookings are awaiting payment. Every unpaid balance has
                    been settled or is currently processing.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {awaitingBookings.map((booking) => (
                      <BookingListItem
                        key={booking._id}
                        booking={booking}
                        actions={
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedBooking(booking)}
                          >
                            <Eye aria-hidden="true" />
                            View details
                          </Button>
                        }
                      />
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <div>
                  <h2 className="font-heading text-xl font-semibold text-foreground">
                    All transactions
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Every booking record with its payment status and amount.
                  </p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <label
                        htmlFor="manager-payments-search"
                        className="sr-only"
                      >
                        Search transactions
                      </label>
                      <input
                        id="manager-payments-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search transaction ID, package, event type, or venue..."
                        className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="manager-payments-status"
                        className="sr-only"
                      >
                        Filter by payment status
                      </label>
                      <select
                        id="manager-payments-status"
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
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                    <p className="text-xs text-muted-foreground">
                      {filteredBookings.length} of {bookings.length} transaction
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
                </div>

                {filteredBookings.length === 0 ? (
                  <EmptyState
                    icon={<Search className="size-6" aria-hidden="true" />}
                    title="No transactions match your filters"
                    description="Try a different search term or payment status."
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
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    <div
                      role="region"
                      aria-label="Payment transactions"
                      tabIndex={0}
                      className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
                    >
                      <table className="w-full min-w-[840px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                            <th
                              scope="col"
                              className="py-3 pr-4 pl-5 font-semibold"
                            >
                              Transaction
                            </th>
                            <th
                              scope="col"
                              className="px-4 py-3 font-semibold"
                            >
                              Event date
                            </th>
                            <th
                              scope="col"
                              className="px-4 py-3 text-right font-semibold"
                            >
                              Amount
                            </th>
                            <th
                              scope="col"
                              className="px-4 py-3 font-semibold"
                            >
                              Booking
                            </th>
                            <th
                              scope="col"
                              className="px-4 py-3 font-semibold"
                            >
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
                                <div className="min-w-0 max-w-[280px]">
                                  <p className="truncate font-semibold text-foreground">
                                    {booking.eventType}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                    {booking.packageSnapshot?.name ??
                                      "Catering package"}
                                  </p>
                                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                                    #{booking._id.slice(-8).toUpperCase()}
                                  </p>
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5">
                                  <CalendarDays
                                    className="size-3.5 text-primary"
                                    aria-hidden="true"
                                  />
                                  {formatDate(booking.eventDate)}
                                </span>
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
                                  aria-label={`View transaction details for ${booking.eventType}`}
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
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}

      <Dialog
        open={Boolean(selectedBooking)}
        onOpenChange={(open) => {
          if (!open) setSelectedBooking(null);
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Transaction details</DialogTitle>
            <DialogDescription>
              {selectedBooking
                ? `Payment and booking record for ${selectedBooking.eventType}.`
                : "Payment and booking record."}
            </DialogDescription>
          </DialogHeader>

          {selectedBooking && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    Amount
                  </p>
                  <p className="mt-1 font-heading text-3xl font-semibold tracking-tight text-foreground">
                    {formatCurrency(selectedBooking.totalAmount)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <StatusBadge status={selectedBooking.status} />
                  <StatusBadge
                    status={selectedBooking.paymentStatus}
                    kind="payment"
                  />
                </div>
              </div>

              <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Transaction ID
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs break-all text-foreground">
                    {selectedBooking._id}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Package
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {selectedBooking.packageSnapshot?.name ??
                      "Catering package"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Event type
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {selectedBooking.eventType}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Event date
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {formatDate(selectedBooking.eventDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Venue
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {selectedBooking.location || "Venue not set"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Guests
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {formatNumber(selectedBooking.guestCount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Customer ID
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs break-all text-foreground">
                    {selectedBooking.customerId || "Not available"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Booking created
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {formatDate(selectedBooking.createdAt, timestampFormat)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Last updated
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {formatDate(selectedBooking.updatedAt, timestampFormat)}
                  </dd>
                </div>
              </dl>

              {selectedBooking.specialInstructions && (
                <div className="rounded-xl border border-border bg-background/60 p-3 text-sm">
                  <p className="text-xs font-medium text-muted-foreground">
                    Special instructions
                  </p>
                  <p className="mt-1 leading-relaxed text-muted-foreground">
                    {selectedBooking.specialInstructions}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Close
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
