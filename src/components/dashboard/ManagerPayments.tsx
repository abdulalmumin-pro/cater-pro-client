"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Info,
  ReceiptText,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { useDebounce } from "@/hooks/useDebounce";
import { formatCurrency, formatDate } from "@/lib/format";
import { PAYMENT_STATUSES, type PaymentStatus } from "@/types";

type PaymentFilter = "All" | PaymentStatus;

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-48";

function PaymentsSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading payments" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function ManagerPayments() {
  const { state, refresh } = useBookings("manager");
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("All");
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const bookings = useMemo(
    () => (state.status === "success" ? state.bookings : []),
    [state],
  );

  const totals = useMemo(() => {
    const result = {
      paid: 0,
      pending: 0,
      unpaid: 0,
      refunded: 0,
    };

    for (const booking of bookings) {
      const amount = Number.isFinite(booking.totalAmount)
        ? booking.totalAmount
        : 0;

      switch (booking.paymentStatus) {
        case "Paid":
          result.paid += amount;
          break;
        case "Pending":
          result.pending += amount;
          break;
        case "Refunded":
          result.refunded += amount;
          break;
        case "Failed":
        case "Unpaid":
        default:
          result.unpaid += amount;
          break;
      }
    }

    return result;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesPayment =
        paymentFilter === "All" || booking.paymentStatus === paymentFilter;
      if (!matchesPayment) return false;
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
        description="Track paid, pending, unpaid, and refunded booking amounts for your events."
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

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Paid"
              value={formatCurrency(totals.paid)}
              description="Payments settled across all bookings."
              icon={Wallet}
              tone="success"
            />
            <StatCard
              title="Payment pending"
              value={formatCurrency(totals.pending)}
              description="Payments currently being processed."
              icon={ReceiptText}
              tone="warning"
            />
            <StatCard
              title="Unpaid"
              value={formatCurrency(totals.unpaid)}
              description="Outstanding amounts, including failed attempts."
              icon={ReceiptText}
              tone="neutral"
            />
            <StatCard
              title="Refunded"
              value={formatCurrency(totals.refunded)}
              description="Amounts returned to customers."
              icon={Wallet}
              tone="primary"
            />
          </div>

          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="manager-payments-search" className="sr-only">
                  Search payment records
                </label>
                <input
                  id="manager-payments-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search package, event type, or venue..."
                  className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
                />
              </div>

              <div>
                <label htmlFor="manager-payments-status" className="sr-only">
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
                {filteredBookings.length} of {bookings.length} payment record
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
          )}

          {bookings.length > 0 && filteredBookings.length === 0 && (
            <EmptyState
              icon={<Search className="size-6" aria-hidden="true" />}
              title="No payment records match your filters"
              description="Try a different search term or payment status."
              action={
                <Button type="button" variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          )}

          {filteredBookings.length > 0 && (
            <ul className="space-y-3">
              {filteredBookings.map((booking) => (
                <li key={booking._id}>
                  <article className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                          {booking.eventType}
                        </p>
                        <h2 className="mt-1 font-heading text-lg font-semibold tracking-tight text-foreground">
                          {booking.packageSnapshot?.name ?? "Catering package"}
                        </h2>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            {formatDate(booking.eventDate)}
                          </span>
                          <span>{booking.location || "Venue not set"}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end lg:gap-2">
                        <p className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                          {formatCurrency(booking.totalAmount)}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={booking.status} />
                          <StatusBadge
                            status={booking.paymentStatus}
                            kind="payment"
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
