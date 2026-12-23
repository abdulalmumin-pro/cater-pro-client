"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CreditCard,
  FileText,
  History,
  MapPin,
  ReceiptText,
  RotateCcw,
  Users,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Spinner } from "@/components/shared/Spinner";
import {
  BookingTimelineNote,
  StatusBadge,
} from "@/components/shared/StatusBadge";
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
import { useCustomerPayments } from "@/hooks/usePayments";
import { ApiError, api } from "@/lib/api";
import { extractApiRecord, getApiErrorMessage } from "@/lib/data";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import { normalizeBooking } from "@/lib/normalizers";
import { initiateBookingPayment } from "@/lib/payments";
import { cn } from "@/lib/utils";
import type { Booking, PaymentRecord } from "@/types";

interface CustomerBookingDetailsProps {
  bookingId: string;
}

type DetailState =
  | { status: "loading" }
  | { status: "success"; booking: Booking }
  | { status: "error"; message: string; notFound: boolean };

const PROGRESS_STEPS = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
] as const;

const PAYMENT_METHODS = ["Card", "Mobile Banking", "Bank Transfer"] as const;
type PaymentMethod = (typeof PAYMENT_METHODS)[number];

function getPaymentTime(payment: PaymentRecord): number {
  const raw = payment.paidAt ?? payment.createdAt;
  if (!raw) return 0;
  const time = new Date(raw).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function mergePaymentHistory(history: PaymentRecord[]): PaymentRecord[] {
  const seen = new Set<string>();
  const merged: PaymentRecord[] = [];

  for (const [index, payment] of history.entries()) {
    const key = payment.transactionId
      ? `txn:${payment.transactionId}`
      : payment._id
        ? `id:${payment._id}`
        : `fallback:${payment.amount}:${payment.method}:${payment.createdAt ?? payment.paidAt ?? index}`;

    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(payment);
  }

  return merged.sort((a, b) => getPaymentTime(b) - getPaymentTime(a));
}

function BookingProgressStepper({ status }: { status: Booking["status"] }) {
  const isClosed = status === "Rejected" || status === "Cancelled";
  const currentIndex = PROGRESS_STEPS.findIndex((step) => step === status);
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;

  return (
    <div
      role="region"
      aria-label="Booking progress"
      tabIndex={0}
      className="relative overflow-x-auto rounded-lg pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
    >
      <ol
        aria-label="Booking progress"
        className="grid min-w-[620px] grid-cols-5 gap-2"
      >
        {PROGRESS_STEPS.map((step, index) => {
          const isComplete = isClosed ? index === 0 : index < activeIndex;
          const isCurrent = !isClosed && index === activeIndex;
          const isReached = isComplete || isCurrent;
          const showCheck =
            isComplete || (isCurrent && status === "Completed");

          return (
            <li
              key={step}
              aria-current={isCurrent ? "step" : undefined}
              className="relative flex flex-col items-center text-center"
            >
              {index < PROGRESS_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-4 left-1/2 h-0.5 w-full",
                    !isClosed && index < activeIndex
                      ? "bg-primary"
                      : "bg-border",
                  )}
                />
              )}
              <span
                className={cn(
                  "relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors",
                  isReached
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground",
                )}
              >
                {showCheck ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "mt-2 text-xs",
                  isCurrent
                    ? "font-semibold text-foreground"
                    : isReached
                      ? "font-medium text-foreground"
                      : "font-medium text-muted-foreground",
                )}
              >
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div
      className="space-y-5"
      aria-label="Loading booking details"
      aria-busy="true"
    >
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-52 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

export function CustomerBookingDetails({
  bookingId,
}: CustomerBookingDetailsProps) {
  const [state, setState] = useState<DetailState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Card");
  const [isPaying, setIsPaying] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const { state: paymentsState, refresh: refreshPayments } =
    useCustomerPayments();

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadBooking() {
      setState({ status: "loading" });
      try {
        const payload = await api.get<unknown>(
          `/bookings/${encodeURIComponent(bookingId)}`,
          { cache: "no-store" },
        );
        if (!active) return;

        const record = extractApiRecord(payload);
        const booking = record ? normalizeBooking(record) : null;

        if (!booking) {
          setState({
            status: "error",
            message: "We couldn't find this booking.",
            notFound: true,
          });
          return;
        }

        setState({ status: "success", booking });
      } catch (error) {
        if (!active) return;
        const notFound =
          (error instanceof ApiError && error.status === 404) ||
          (error instanceof Error &&
            error.message.toLowerCase().includes("not found"));

        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load this booking. Please try again.",
          ),
          notFound,
        });
      }
    }

    void loadBooking();

    return () => {
      active = false;
    };
  }, [bookingId, refreshKey]);

  async function handleCancelBooking() {
    try {
      await api.patch(`/bookings/${encodeURIComponent(bookingId)}/cancel`);
      toast.success("Booking request cancelled.");
      setCancelOpen(false);
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to cancel this booking. Please try again.",
        ),
      );
      setCancelOpen(false);
    }
  }

  async function handlePayNow() {
    if (state.status !== "success" || isPaying) return;

    setIsPaying(true);
    try {
      const { gatewayUrl } = await initiateBookingPayment(
        bookingId,
        paymentMethod,
      );

      if (!gatewayUrl) {
        throw new Error(
          "The payment gateway did not provide a redirect URL. Please try again.",
        );
      }

      toast.success("Redirecting to secure payment...", {
        id: "payment-initiate",
        description:
          "Complete the payment on the gateway page, then you'll return here for verification.",
      });
      window.location.assign(gatewayUrl);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to start payment. Please try again.",
        ),
      );
      setIsPaying(false);
    }
  }

  async function handleReviewSubmit() {
    if (reviewSubmitting) return;
    const comment = reviewComment.trim();

    if (!comment) {
      setReviewError("Share a short comment about the catering service.");
      return;
    }

    if (comment.length > 2000) {
      setReviewError("Comment must be at most 2000 characters.");
      return;
    }

    setReviewSubmitting(true);
    setReviewError("");

    try {
      await api.post("/reviews", {
        bookingId,
        rating: reviewRating,
        comment,
      });
      setReviewSubmitted(true);
      setReviewComment("");
      toast.success("Review submitted.", {
        description: "Thank you for sharing your experience with other customers.",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setReviewSubmitted(true);
        setReviewComment("");
      }
      setReviewError(
        getApiErrorMessage(
          error,
          "Unable to submit your review. Please try again.",
        ),
      );
    } finally {
      setReviewSubmitting(false);
    }
  }

  const backButton = (
    <Button asChild variant="outline" size="sm">
      <Link href="/dashboard/customer/bookings">
        <ArrowLeft aria-hidden="true" />
        Back to bookings
      </Link>
    </Button>
  );

  if (state.status === "loading") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              Customer workspace
            </p>
            <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground">
              Booking Details
            </h1>
          </div>
          {backButton}
        </div>
        <DetailsSkeleton />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground">
            Booking Details
          </h1>
          {backButton}
        </div>
        <ErrorState
          title={
            state.notFound ? "Booking not found" : "We couldn't load this booking"
          }
          description={
            state.notFound
              ? "This booking may not exist, or your account does not have access to it."
              : state.message
          }
          onRetry={state.notFound ? undefined : refresh}
          action={backButton}
        />
      </div>
    );
  }

  const { booking } = state;
  const snapshot = booking.packageSnapshot;
  const packageName = snapshot?.name ?? "Catering package";
  const isClosed =
    booking.status === "Rejected" || booking.status === "Cancelled";
  const canPayNow =
    booking.status === "Completed" && booking.paymentStatus !== "Paid";

  const recordedHistory = booking.paymentHistory ?? [];
  const liveHistory =
    paymentsState.status === "success"
      ? paymentsState.payments.filter(
          (payment) =>
            payment.bookingId?.toLowerCase() === booking._id.toLowerCase(),
        )
      : [];
  const mergedHistory = mergePaymentHistory([
    ...liveHistory,
    ...recordedHistory,
  ]);
  const paymentHistory: PaymentRecord[] =
    mergedHistory.length > 0
      ? mergedHistory
      : booking.paymentStatus === "Paid"
        ? [
            {
              _id: "recorded-payment",
              amount: booking.totalAmount,
              method: "Recorded payment",
              status: "Paid",
              paidAt: booking.updatedAt ?? booking.createdAt,
            },
          ]
        : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Customer workspace
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground">
            Booking Details
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Placed {formatDateTime(booking.createdAt)}
          </p>
        </div>
        {backButton}
      </div>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {booking.eventType}
            </p>
            <h2 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground">
              {packageName}
            </h2>
            <div className="mt-4">
              <BookingTimelineNote
                status={booking.status}
                paymentStatus={booking.paymentStatus}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={booking.status} />
            <StatusBadge status={booking.paymentStatus} kind="payment" />
          </div>
        </div>

        {booking.status === "Pending" && (
          <div className="mt-5 border-t border-border/70 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setCancelOpen(true)}
            >
              <XCircle aria-hidden="true" />
              Cancel booking request
            </Button>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Booking progress
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Follow your request from confirmation through event completion.
            </p>
          </div>
          <StatusBadge status={booking.status} />
        </div>

        <div className="mt-5">
          <BookingProgressStepper status={booking.status} />
        </div>

        {isClosed && (
          <p className="mt-4 rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 text-sm leading-relaxed text-destructive">
            {booking.status === "Cancelled"
              ? "This booking request was cancelled before the event was confirmed."
              : "The caterer could not accept this booking request. Browse packages to send a new request."}
          </p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <h2 className="font-heading text-xl font-semibold text-foreground">
            Event details
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3 rounded-xl bg-background/60 p-3.5">
              <CalendarDays
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs text-muted-foreground">Event date</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDate(booking.eventDate, {
                    weekday: "short",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-background/60 p-3.5">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs text-muted-foreground">
                  Venue or location
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {booking.location || "—"}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-background/60 p-3.5">
              <Users
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs text-muted-foreground">Guest count</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatNumber(booking.guestCount)} guests
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-background/60 p-3.5">
              <FileText
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">
                  Special instructions
                </dt>
                <dd className="mt-0.5 whitespace-pre-line break-words font-medium text-foreground">
                  {booking.specialInstructions || "None provided."}
                </dd>
              </div>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Payment summary
            </h2>
            <StatusBadge status={booking.paymentStatus} kind="payment" />
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4 border-b border-border/70 pb-3">
              <dt className="text-muted-foreground">Price per person</dt>
              <dd className="font-medium text-foreground">
                {formatCurrency(snapshot?.pricePerPerson)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-b border-border/70 pb-3">
              <dt className="text-muted-foreground">Guest count</dt>
              <dd className="font-medium text-foreground">
                {formatNumber(booking.guestCount)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl bg-primary/5 p-3.5">
              <dt className="flex items-center gap-2 font-semibold text-foreground">
                <ReceiptText
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Total amount
              </dt>
              <dd className="font-heading text-xl font-semibold text-foreground">
                {formatCurrency(booking.totalAmount)}
              </dd>
            </div>
          </dl>

          <p className="mt-4 rounded-xl border border-border bg-background/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
            The total is calculated by the server from your package&apos;s
            per-person price and guest count.{" "}
            {booking.status === "Completed"
              ? booking.paymentStatus === "Paid"
                ? "Payment has been received in full for this completed event."
                : "Your event is complete. Pay the full balance below to settle this booking."
              : "Full payment becomes available once the booking status becomes Completed."}
          </p>

          {canPayNow && (
            <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Payment is now due
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    Pay the full balance of{" "}
                    {formatCurrency(booking.totalAmount)} for this completed
                    event.
                  </p>
                </div>
                <Button type="button" onClick={() => setPayOpen(true)}>
                  <CreditCard aria-hidden="true" />
                  Pay Now
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-xl font-semibold text-foreground">
              <History className="size-5 text-primary" aria-hidden="true" />
              Payment history
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every payment transaction recorded for this booking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={booking.paymentStatus} kind="payment" />
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/customer/payments">
                <ReceiptText aria-hidden="true" />
                All payments
              </Link>
            </Button>
          </div>
        </div>

        {paymentHistory.length === 0 && paymentsState.status === "loading" ? (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm leading-relaxed text-muted-foreground">
            Loading payment history...
          </p>
        ) : paymentHistory.length === 0 && paymentsState.status === "error" ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              We couldn&apos;t load payment transactions from the payment
              service. {paymentsState.message}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refreshPayments}
            >
              <RotateCcw aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : paymentHistory.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm leading-relaxed text-muted-foreground">
            No payment transactions yet. Payment can be completed once your
            event is marked Completed.
          </p>
        ) : (
          <div
            role="region"
            aria-label="Payment history for this booking"
            tabIndex={0}
            className="relative mt-4 overflow-x-auto rounded-xl border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
          >
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">
                Payment history for this booking
              </caption>
              <thead>
                <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  <th scope="col" className="py-3 pr-4 pl-4 font-semibold">
                    Transaction
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Method
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Date
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Amount
                  </th>
                  <th scope="col" className="py-3 pr-4 pl-4 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {paymentHistory.map((payment, index) => (
                  <tr key={payment._id ?? `payment-${index}`}>
                    <td className="py-3.5 pr-4 pl-4">
                      <p className="font-mono text-xs break-all text-foreground">
                        {payment.transactionId
                          ? payment.transactionId
                          : payment._id && payment._id !== "recorded-payment"
                            ? `#${payment._id.slice(-8).toUpperCase()}`
                            : `Payment ${index + 1}`}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {payment.method}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">
                      {formatDateTime(payment.paidAt ?? payment.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap text-foreground">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className="py-3.5 pr-4 pl-4">
                      <StatusBadge status={payment.status} kind="payment" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {booking.status === "Completed" && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <h2 className="font-heading text-xl font-semibold text-foreground">
            Review this catering service
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Completed events can leave one review for {packageName}. Your
            feedback helps other customers choose a caterer.
          </p>

          {reviewSubmitted ? (
            <p
              role="status"
              className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-relaxed text-foreground"
            >
              Thank you for reviewing this booking. Your review is now visible
              on the package page.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <fieldset>
                <legend className="text-sm font-medium text-foreground">
                  Rating
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setReviewRating(value)}
                      aria-pressed={reviewRating === value}
                      aria-label={`${value} out of 5 stars`}
                      disabled={reviewSubmitting}
                      className={cn(
                        "inline-flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60",
                        reviewRating === value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                      )}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="booking-review-comment"
                  className="text-sm font-medium text-foreground"
                >
                  Comment
                </label>
                <textarea
                  id="booking-review-comment"
                  value={reviewComment}
                  onChange={(event) => {
                    setReviewComment(event.target.value);
                    if (reviewError) setReviewError("");
                  }}
                  rows={4}
                  maxLength={2000}
                  disabled={reviewSubmitting}
                  placeholder="Tell other customers about the food, service, and overall experience..."
                  aria-invalid={reviewError ? true : undefined}
                  className="mt-1.5 w-full resize-y rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              {reviewError && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {reviewError}
                </p>
              )}

              <Button
                type="button"
                onClick={handleReviewSubmit}
                disabled={reviewSubmitting}
              >
                {reviewSubmitting && (
                  <Spinner size="sm" className="text-current" />
                )}
                {reviewSubmitting ? "Submitting review..." : "Submit review"}
              </Button>
            </div>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Selected package
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A snapshot of the package at the time you booked.
            </p>
          </div>
          {snapshot?.packageId && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/packages/${encodeURIComponent(snapshot.packageId)}`}>
                View package page
              </Link>
            </Button>
          )}
        </div>

        {snapshot ? (
          <div className="mt-4 space-y-5">
            {snapshot.description && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {snapshot.description}
              </p>
            )}

            {snapshot.additionalInfo && (
              <div className="rounded-xl border border-border bg-background/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Additional information
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground">
                  {snapshot.additionalInfo}
                </p>
              </div>
            )}

            <div>
              <h3 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
                <UtensilsCrossed
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Menu items ({snapshot.menuItems.length})
              </h3>

              {snapshot.menuItems.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm text-muted-foreground">
                  No menu items were included in this package snapshot.
                </p>
              ) : (
                <ul className="mt-3 grid grid-cols-1 auto-rows-fr gap-3 sm:grid-cols-2">
                  {snapshot.menuItems.map((item, index) => (
                    <li
                      key={item._id ?? `${item.name}-${index}`}
                      className="h-full rounded-xl border border-border bg-background/60 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium text-foreground">
                          {item.name}
                        </p>
                        <span className="rounded-full bg-accent/60 px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                          {item.foodCategory}
                        </span>
                      </div>
                      {item.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm text-muted-foreground">
            Package details were not stored with this booking.
          </p>
        )}
      </section>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this booking request?"
        description={`This will cancel your pending request for ${packageName}. This action cannot be undone.`}
        confirmLabel="Cancel request"
        cancelLabel="Keep booking"
        confirmVariant="destructive"
        onConfirm={handleCancelBooking}
      />

      <Dialog
        open={payOpen}
        onOpenChange={(open) => {
          if (!isPaying) setPayOpen(open);
        }}
      >
        <DialogContent showCloseButton={!isPaying}>
          <DialogHeader>
            <DialogTitle>Complete payment</DialogTitle>
            <DialogDescription>
              Pay {formatCurrency(booking.totalAmount)} for {packageName}.
              Choose a payment method to continue.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">
                  Amount due
                </span>
                <span className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Booking #{booking._id.slice(-8).toUpperCase()} &middot;{" "}
                {booking.eventType} &middot; {formatDate(booking.eventDate)}
              </p>
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-foreground">
                Payment method
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm transition-colors",
                      paymentMethod === method
                        ? "border-primary bg-primary/5 font-medium text-foreground"
                        : "border-border bg-background/60 text-muted-foreground hover:border-primary/30",
                    )}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={method}
                      checked={paymentMethod === method}
                      onChange={() => setPaymentMethod(method)}
                      disabled={isPaying}
                      className="accent-primary"
                    />
                    {method}
                  </label>
                ))}
              </div>
            </fieldset>

            <p className="rounded-xl border border-border bg-background/60 p-3 text-xs leading-relaxed text-muted-foreground">
              You&apos;ll be redirected to the payment gateway to complete the
              full payment. Your booking is marked Paid only after the backend
              verifies the gateway response.
            </p>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isPaying}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="button" onClick={handlePayNow} disabled={isPaying}>
              {isPaying ? (
                <Spinner size="sm" className="text-current" />
              ) : (
                <CreditCard aria-hidden="true" />
              )}
              {isPaying
                ? "Starting payment..."
                : `Pay ${formatCurrency(booking.totalAmount)}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
