"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import { AdminBookingDetailsDialog } from "@/components/dashboard/AdminBookingDetailsDialog";
import { BookingListItem } from "@/components/dashboard/BookingListItem";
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
import { PAYMENT_STATUSES, type PaymentStatus } from "@/types";
import type { AdminBooking } from "@/types/admin";

type TransactionsState =
  | { status: "loading" }
  | { status: "success"; transactions: AdminBooking[] }
  | { status: "error"; message: string };

type PaymentFilter = "All" | PaymentStatus;

const AWAITING_PAYMENT_STATUSES = new Set<PaymentStatus>(["Unpaid", "Failed"]);

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-52";

function TransactionsSkeleton() {
  return (
    <div
      className="space-y-5"
      aria-label="Loading transactions"
      aria-busy="true"
    >
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

function getEventTime(booking: AdminBooking): number {
  const time = new Date(booking.eventDate).getTime();
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

export function AdminTransactions() {
  const [state, setState] = useState<TransactionsState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("All");
  const [selectedBooking, setSelectedBooking] = useState<AdminBooking | null>(
    null,
  );
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadTransactions() {
      setState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminBooking[];
        }>("/transactions");
        if (!active) return;
        setState({ status: "success", transactions: response.data });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load transactions. Please try again.",
          ),
        });
      }
    }

    void loadTransactions();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const transactions = useMemo(
    () => (state.status === "success" ? state.transactions : []),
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

    for (const booking of transactions) {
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
  }, [transactions]);

  const awaitingBookings = useMemo(
    () =>
      transactions
        .filter((booking) =>
          AWAITING_PAYMENT_STATUSES.has(booking.paymentStatus),
        )
        .sort((a, b) => getEventTime(a) - getEventTime(b)),
    [transactions],
  );

  const filteredTransactions = useMemo(() => {
    return transactions.filter((booking) => {
      if (
        paymentFilter !== "All" &&
        booking.paymentStatus !== paymentFilter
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
        booking.managerName ?? "",
        booking.managerBusinessName ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(debouncedSearch);
    });
  }, [debouncedSearch, paymentFilter, transactions]);

  const hasFilters = search.trim() !== "" || paymentFilter !== "All";

  function clearFilters() {
    setSearch("");
    setPaymentFilter("All");
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Transactions"
        description="Track received revenue, pending payments, refunds, and outstanding balances across every booking on CaterPro."
      />

      {state.status === "loading" && <TransactionsSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load transactions"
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
              Transaction figures are derived from platform booking records and
              their payment status. Each booking&apos;s payment history is
              available from its detail view.
            </p>
          </div>

          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Received revenue"
              value={formatCurrency(totals.paid)}
              description={`${formatNumber(totals.paidCount)} paid booking${totals.paidCount === 1 ? "" : "s"} across the platform.`}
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

          {transactions.length === 0 ? (
            <EmptyState
              icon={<Wallet className="size-6" aria-hidden="true" />}
              title="No transactions yet"
              description="Once customers book catering packages, booking amounts and payment status will appear here."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/dashboard/admin/bookings">
                    View all bookings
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
                  <div className="space-y-3 rounded-2xl border border-warning/25 bg-warning/[0.04] p-3 sm:p-4">
                    {awaitingBookings.map((booking) => (
                      <BookingListItem
                        key={booking._id}
                        booking={booking}
                        className="border-warning/30 bg-card"
                        actions={
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`View payment details for ${booking.eventType}`}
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
                        htmlFor="admin-transactions-search"
                        className="sr-only"
                      >
                        Search transactions
                      </label>
                      <input
                        id="admin-transactions-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search transaction ID, customer, manager, package, or event..."
                        className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-transactions-status"
                        className="sr-only"
                      >
                        Filter by payment status
                      </label>
                      <select
                        id="admin-transactions-status"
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
                      {filteredTransactions.length} of {transactions.length}{" "}
                      transaction{transactions.length === 1 ? "" : "s"} shown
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

                {filteredTransactions.length === 0 ? (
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
                    aria-label="All transactions"
                    tabIndex={0}
                    className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
                  >
                      <table className="w-full min-w-[1080px] text-left text-sm">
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
                              Customer
                            </th>
                            <th
                              scope="col"
                              className="px-4 py-3 font-semibold"
                            >
                              Manager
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
                          {filteredTransactions.map((booking) => (
                            <tr
                              key={booking._id}
                              className="align-middle transition-colors hover:bg-background/40"
                            >
                              <td className="py-4 pr-4 pl-5">
                                <div className="min-w-0 max-w-[230px]">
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
                                <p className="max-w-[160px] truncate text-foreground">
                                  {booking.customerName || "Customer"}
                                </p>
                                <p className="mt-0.5 max-w-[160px] truncate text-xs text-muted-foreground">
                                  {booking.customerEmail || booking.customerId}
                                </p>
                              </td>
                              <td className="px-4 py-4">
                                <p className="max-w-[170px] truncate text-foreground">
                                  {booking.managerBusinessName ||
                                    booking.managerName ||
                                    "Unassigned"}
                                </p>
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

      <AdminBookingDetailsDialog
        open={Boolean(selectedBooking)}
        onOpenChange={(open) => {
          if (!open) setSelectedBooking(null);
        }}
        booking={selectedBooking}
        title="Transaction details"
      />
    </div>
  );
}
