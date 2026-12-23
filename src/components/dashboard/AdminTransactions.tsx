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
import type { AdminTransaction } from "@/types/admin";

type TransactionsState =
  | { status: "loading" }
  | { status: "success"; transactions: AdminTransaction[] }
  | { status: "error"; message: string };

type PaymentFilter = "All" | PaymentStatus;

const AWAITING_PAYMENT_STATUSES = new Set<PaymentStatus>([
  "Unpaid",
  "Pending",
  "Failed",
]);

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

function getEventTime(transaction: AdminTransaction): number {
  const time = new Date(transaction.eventDate).getTime();
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

export function AdminTransactions() {
  const [state, setState] = useState<TransactionsState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("All");
  const [selectedTransaction, setSelectedTransaction] =
    useState<AdminTransaction | null>(null);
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
          data: AdminTransaction[];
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

  const awaitingTransactions = useMemo(() => {
    const paidBookingIds = new Set(
      transactions
        .filter((transaction) => transaction.paymentStatus === "Paid")
        .map((transaction) => transaction.bookingId || transaction._id),
    );
    const seenBookingIds = new Set<string>();
    const awaiting: AdminTransaction[] = [];

    for (const transaction of transactions) {
      const bookingKey = transaction.bookingId || transaction._id;
      if (transaction.status !== "Completed") continue;
      if (!AWAITING_PAYMENT_STATUSES.has(transaction.paymentStatus)) continue;
      // A booking that already has a successful payment must not be counted as
      // awaiting payment just because an earlier attempt failed.
      if (paidBookingIds.has(bookingKey) || seenBookingIds.has(bookingKey)) {
        continue;
      }
      seenBookingIds.add(bookingKey);
      awaiting.push(transaction);
    }

    return awaiting.sort((a, b) => getEventTime(a) - getEventTime(b));
  }, [transactions]);

  const totals = useMemo(() => {
    const result = {
      paid: 0,
      pending: 0,
      awaiting: 0,
      refunded: 0,
      paidCount: 0,
      pendingCount: 0,
      awaitingCount: awaitingTransactions.length,
      refundedCount: 0,
    };

    for (const transaction of transactions) {
      const amount = Number.isFinite(transaction.totalAmount)
        ? transaction.totalAmount
        : 0;

      if (transaction.paymentStatus === "Paid") {
        result.paid += amount;
        result.paidCount += 1;
        continue;
      }

      if (transaction.paymentStatus === "Refunded") {
        result.refunded += amount;
        result.refundedCount += 1;
        continue;
      }

      if (transaction.paymentStatus === "Pending") {
        result.pending += amount;
        result.pendingCount += 1;
      }
    }

    result.awaiting = awaitingTransactions.reduce(
      (sum, transaction) =>
        sum +
        (Number.isFinite(transaction.totalAmount)
          ? transaction.totalAmount
          : 0),
      0,
    );

    return result;
  }, [awaitingTransactions, transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      if (
        paymentFilter !== "All" &&
        transaction.paymentStatus !== paymentFilter
      ) {
        return false;
      }
      if (!debouncedSearch) return true;

      const haystack = [
        transaction._id,
        transaction.bookingId,
        transaction.transactionId,
        transaction.paymentMethod,
        transaction.eventType,
        transaction.location,
        transaction.status,
        transaction.paymentStatus,
        transaction.packageSnapshot?.name ?? "",
        transaction.packageName ?? "",
        transaction.customerName ?? "",
        transaction.customerEmail ?? "",
        transaction.managerName ?? "",
        transaction.managerBusinessName ?? "",
        ...(transaction.paymentHistory ?? []).flatMap((payment) => [
          payment.transactionId ?? "",
          payment.method ?? "",
          payment.status ?? "",
          payment._id ?? "",
        ]),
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
              Transaction figures are derived from verified payment records and
              completed bookings that are still awaiting payment. Refunded and
              failed attempts remain visible in the transaction list.
            </p>
          </div>

          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Received revenue"
              value={formatCurrency(totals.paid)}
              description={`${formatNumber(totals.paidCount)} successful payment${totals.paidCount === 1 ? "" : "s"} across the platform.`}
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
              description={`${formatNumber(totals.awaitingCount)} completed event${totals.awaitingCount === 1 ? "" : "s"} still awaiting payment.`}
              icon={Clock}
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
                      Completed events with an unpaid, pending, or failed
                      payment that still need collection.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-3 py-1 text-xs font-semibold text-warning">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {formatNumber(awaitingTransactions.length)} booking
                    {awaitingTransactions.length === 1 ? "" : "s"} ·{" "}
                    {formatCurrency(totals.awaiting)} outstanding
                  </span>
                </div>

                {awaitingTransactions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
                    No completed events are awaiting payment. Every completed
                    event is either paid or refunded.
                  </div>
                ) : (
                  <div className="space-y-3 rounded-2xl border border-warning/25 bg-warning/[0.04] p-3 sm:p-4">
                    {awaitingTransactions.map((transaction) => (
                      <BookingListItem
                        key={transaction.bookingId || transaction._id}
                        booking={transaction}
                        className="border-warning/30 bg-card"
                        actions={
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`View payment details for ${transaction.eventType}`}
                            onClick={() => setSelectedTransaction(transaction)}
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
                    Every payment attempt with its transaction ID, method,
                    amount, and status.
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
                          {filteredTransactions.map((transaction) => (
                            <tr
                              key={transaction._id}
                              className="align-middle transition-colors hover:bg-background/40"
                            >
                              <td className="py-4 pr-4 pl-5">
                                <div className="min-w-0 max-w-[250px]">
                                  <p className="truncate font-semibold text-foreground">
                                    {transaction.eventType}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                    {transaction.packageSnapshot?.name ??
                                      transaction.packageName ??
                                      "Catering package"}
                                  </p>
                                  <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                                    {transaction.transactionId
                                      ? `Txn ${transaction.transactionId}`
                                      : `Booking #${(transaction.bookingId || transaction._id).slice(-8).toUpperCase()}`}
                                  </p>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <p className="max-w-[160px] truncate text-foreground">
                                  {transaction.customerName || "Customer"}
                                </p>
                                <p className="mt-0.5 max-w-[160px] truncate text-xs text-muted-foreground">
                                  {transaction.customerEmail ||
                                    transaction.customerId}
                                </p>
                              </td>
                              <td className="px-4 py-4">
                                <p className="max-w-[170px] truncate text-foreground">
                                  {transaction.managerBusinessName ||
                                    transaction.managerName ||
                                    "Unassigned"}
                                </p>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5">
                                  <CalendarDays
                                    className="size-3.5 text-primary"
                                    aria-hidden="true"
                                  />
                                  {formatDate(transaction.eventDate)}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                                {formatCurrency(transaction.totalAmount)}
                              </td>
                              <td className="px-4 py-4">
                                <StatusBadge status={transaction.status} />
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex flex-col items-start gap-1">
                                  <StatusBadge
                                    status={transaction.paymentStatus}
                                    kind="payment"
                                  />
                                  <span className="max-w-[150px] truncate text-xs text-muted-foreground">
                                    {transaction.paymentMethod || "—"}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 pr-5 pl-4 text-right">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  aria-label={`View transaction details for ${transaction.eventType}`}
                                  onClick={() =>
                                    setSelectedTransaction(transaction)
                                  }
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
        open={Boolean(selectedTransaction)}
        onOpenChange={(open) => {
          if (!open) setSelectedTransaction(null);
        }}
        booking={selectedTransaction}
        title="Transaction details"
      />
    </div>
  );
}
