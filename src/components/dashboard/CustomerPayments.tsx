"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  ReceiptText,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { useCustomerPayments } from "@/hooks/usePayments";
import { useDebounce } from "@/hooks/useDebounce";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import {
  PAYMENT_STATUSES,
  type Booking,
  type PaymentRecord,
  type PaymentStatus,
} from "@/types";

type PaymentFilter = "All" | PaymentStatus;

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-48";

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

function getPaymentTime(payment: PaymentRecord): number {
  const raw = payment.createdAt ?? payment.paidAt;
  if (!raw) return 0;

  const time = new Date(raw).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function getPaymentReference(payment: PaymentRecord, index: number): string {
  if (payment.transactionId) return payment.transactionId;
  if (payment._id) return `#${payment._id.slice(-8).toUpperCase()}`;
  return `Payment ${index + 1}`;
}

export function CustomerPayments() {
  const { state, refresh } = useCustomerPayments();
  const { state: bookingsState } = useBookings("customer");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<PaymentFilter>("All");
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const payments = useMemo(() => {
    if (state.status !== "success") return [];
    return [...state.payments].sort(
      (a, b) => getPaymentTime(b) - getPaymentTime(a),
    );
  }, [state]);

  const bookingsById = useMemo(() => {
    const map = new Map<string, Booking>();
    if (bookingsState.status !== "success") return map;

    for (const booking of bookingsState.bookings) {
      map.set(booking._id.toLowerCase(), booking);
    }
    return map;
  }, [bookingsState]);

  const totals = useMemo(() => {
    const result = {
      paid: 0,
      pending: 0,
      failed: 0,
      refunded: 0,
      paidCount: 0,
      pendingCount: 0,
      failedCount: 0,
      refundedCount: 0,
    };

    for (const payment of payments) {
      const amount = Number.isFinite(payment.amount) ? payment.amount : 0;

      switch (payment.status) {
        case "Paid":
          result.paid += amount;
          result.paidCount += 1;
          break;
        case "Refunded":
          result.refunded += amount;
          result.refundedCount += 1;
          break;
        case "Pending":
        case "Unpaid":
          result.pending += amount;
          result.pendingCount += 1;
          break;
        case "Failed":
        default:
          result.failed += amount;
          result.failedCount += 1;
          break;
      }
    }

    return result;
  }, [payments]);

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      if (statusFilter !== "All" && payment.status !== statusFilter) {
        return false;
      }
      if (!debouncedSearch) return true;

      const booking = payment.bookingId
        ? bookingsById.get(payment.bookingId.toLowerCase())
        : undefined;
      const haystack = [
        payment._id ?? "",
        payment.transactionId ?? "",
        payment.method,
        payment.status,
        payment.bookingId ?? "",
        booking?._id ?? "",
        booking?.eventType ?? "",
        booking?.location ?? "",
        booking?.packageSnapshot?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(debouncedSearch);
    });
  }, [bookingsById, debouncedSearch, payments, statusFilter]);

  const hasFilters = search.trim() !== "" || statusFilter !== "All";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="customer"
        title="Payments"
        description="Review every payment transaction on your account, its current status, and the booking it belongs to."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/customer/bookings">
              View bookings
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      {state.status === "loading" && <PaymentsSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load your payments"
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
              Payment records are loaded from the payment service. A transaction
              is marked Paid only after the backend verifies it with the payment
              gateway. To settle an outstanding balance, open a Completed
              booking and choose Pay Now.
            </p>
          </div>

          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Paid"
              value={formatCurrency(totals.paid)}
              description={`${formatNumber(totals.paidCount)} confirmed payment${totals.paidCount === 1 ? "" : "s"}.`}
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              title="Pending"
              value={formatCurrency(totals.pending)}
              description={`${formatNumber(totals.pendingCount)} payment${totals.pendingCount === 1 ? "" : "s"} awaiting verification.`}
              icon={Clock}
              tone="warning"
            />
            <StatCard
              title="Failed"
              value={formatCurrency(totals.failed)}
              description={`${formatNumber(totals.failedCount)} unsuccessful payment attempt${totals.failedCount === 1 ? "" : "s"}.`}
              icon={XCircle}
              tone="neutral"
            />
            <StatCard
              title="Refunded"
              value={formatCurrency(totals.refunded)}
              description={`${formatNumber(totals.refundedCount)} refunded payment${totals.refundedCount === 1 ? "" : "s"}.`}
              icon={RotateCcw}
              tone="primary"
            />
          </div>

          {payments.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="size-6" aria-hidden="true" />}
              title="No payments yet"
              description="Once you pay for a completed booking, every transaction and its verification status will appear here."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/dashboard/customer/bookings">
                    View my bookings
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              }
            />
          ) : (
            <section className="space-y-3">
              <div>
                <h2 className="font-heading text-xl font-semibold text-foreground">
                  Payment transactions
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Every payment attempt recorded for your bookings.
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
                      htmlFor="customer-payments-search"
                      className="sr-only"
                    >
                      Search payments
                    </label>
                    <input
                      id="customer-payments-search"
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search transaction ID, package, event type, or venue..."
                      className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="customer-payments-status"
                      className="sr-only"
                    >
                      Filter by payment status
                    </label>
                    <select
                      id="customer-payments-status"
                      value={statusFilter}
                      onChange={(event) =>
                        setStatusFilter(event.target.value as PaymentFilter)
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
                    {filteredPayments.length} of {payments.length} payment
                    {payments.length === 1 ? "" : "s"} shown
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

              {filteredPayments.length === 0 ? (
                <EmptyState
                  icon={<Search className="size-6" aria-hidden="true" />}
                  title="No payments match your filters"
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
                  aria-label="Your payments"
                  tabIndex={0}
                  className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
                >
                    <table className="w-full min-w-[920px] text-left text-sm">
                      <caption className="sr-only">
                        Payment transactions for your CaterPro bookings
                      </caption>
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
                            Booking
                          </th>
                          <th
                            scope="col"
                            className="px-4 py-3 font-semibold"
                          >
                            Date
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
                            Status
                          </th>
                          <th
                            scope="col"
                            className="py-3 pr-5 pl-4 text-right font-semibold"
                          >
                            Booking details
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {filteredPayments.map((payment, index) => {
                          const booking = payment.bookingId
                            ? bookingsById.get(payment.bookingId.toLowerCase())
                            : undefined;
                          const linkedBookingId =
                            payment.bookingId ?? booking?._id;

                          return (
                            <tr
                              key={
                                payment._id ??
                                payment.transactionId ??
                                `payment-${index}`
                              }
                              className="align-middle transition-colors hover:bg-background/40"
                            >
                              <td className="py-4 pr-4 pl-5">
                                <p className="max-w-[240px] font-mono text-xs font-medium break-all text-foreground">
                                  {getPaymentReference(payment, index)}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {payment.method}
                                </p>
                              </td>
                              <td className="px-4 py-4">
                                <p className="max-w-[240px] truncate font-medium text-foreground">
                                  {booking?.packageSnapshot?.name ??
                                    "Catering booking"}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {booking
                                    ? `${booking.eventType} · ${formatDate(booking.eventDate)}`
                                    : linkedBookingId
                                      ? `Booking #${linkedBookingId.slice(-8).toUpperCase()}`
                                      : "Booking unavailable"}
                                </p>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-muted-foreground">
                                {formatDateTime(
                                  payment.createdAt ?? payment.paidAt,
                                )}
                              </td>
                              <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                                {formatCurrency(payment.amount)}
                              </td>
                              <td className="px-4 py-4">
                                <StatusBadge
                                  status={payment.status}
                                  kind="payment"
                                />
                              </td>
                              <td className="py-4 pr-5 pl-4 text-right">
                                {linkedBookingId ? (
                                  <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                  >
                                    <Link
                                      href={`/dashboard/customer/bookings/${encodeURIComponent(linkedBookingId)}`}
                                    >
                                      View booking
                                    </Link>
                                  </Button>
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    Not available
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
