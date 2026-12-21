import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { StatsAwaitingPaymentSummary } from "@/types/stats";

interface AwaitingPaymentListProps {
  summary: StatsAwaitingPaymentSummary;
  actionHref: string;
  actionLabel?: string;
  description?: string;
  emptyMessage?: string;
}

export function AwaitingPaymentList({
  summary,
  actionHref,
  actionLabel = "View payments",
  description = "Completed events whose full payment has not been confirmed yet.",
  emptyMessage = "No completed bookings are awaiting payment.",
}: AwaitingPaymentListProps) {
  const bookings = summary.bookings.slice(0, 5);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold text-foreground">
            Awaiting payment
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-3 py-1 text-xs font-semibold text-warning">
            <Clock className="size-3.5" aria-hidden="true" />
            {formatNumber(summary.count)} awaiting &middot;{" "}
            {formatCurrency(summary.totalAmount)}
          </span>
          <Button asChild variant="ghost" size="sm">
            <Link href={actionHref}>
              {actionLabel}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      {bookings.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-background/40">
          {bookings.map((booking, index) => (
            <li
              key={booking._id || `${booking.packageName}-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {booking.packageName}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {booking.eventType} &middot; {formatDate(booking.eventDate)}{" "}
                  &middot; {formatNumber(booking.guestCount)} guests &middot;{" "}
                  {formatCurrency(booking.totalAmount)}
                </p>
              </div>
              <StatusBadge status={booking.paymentStatus} kind="payment" />
            </li>
          ))}
        </ul>
      )}

      {summary.count > bookings.length && (
        <p className="mt-3 text-xs text-muted-foreground">
          Showing {bookings.length} of {formatNumber(summary.count)}{" "}
          awaiting-payment bookings.
        </p>
      )}
    </section>
  );
}
