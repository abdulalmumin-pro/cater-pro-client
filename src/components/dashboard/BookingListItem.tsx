import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  UserRound,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types";

interface BookingListItemProps {
  booking: Booking;
  href?: string;
  actions?: ReactNode;
  showPayment?: boolean;
  showCustomer?: boolean;
  className?: string;
}

export function BookingListItem({
  booking,
  href,
  actions,
  showPayment = true,
  showCustomer = false,
  className,
}: BookingListItemProps) {
  const packageName =
    booking.packageSnapshot?.name ?? "Catering package";
  const hasCustomerInfo = Boolean(
    booking.customerName || booking.customerEmail,
  );

  return (
    <article
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:border-primary/25 hover:shadow-card",
        className,
      )}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {booking.eventType}
            </p>
            <h3 className="mt-1 font-heading text-xl font-semibold tracking-tight text-foreground">
              {packageName}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={booking.status} />
            {showPayment && (
              <StatusBadge status={booking.paymentStatus} kind="payment" />
            )}
          </div>
        </div>

        {showCustomer && hasCustomerInfo && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2 text-sm">
            <UserRound
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground">
              {booking.customerName ?? "Customer"}
            </span>
            {booking.customerEmail && (
              <span className="truncate text-xs text-muted-foreground">
                {booking.customerEmail}
              </span>
            )}
          </div>
        )}

        <dl className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex items-start gap-2 rounded-xl bg-background/60 p-3">
            <CalendarDays
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Event date</dt>
              <dd className="mt-0.5 truncate font-medium text-foreground">
                {formatDate(booking.eventDate)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-background/60 p-3">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Venue</dt>
              <dd className="mt-0.5 truncate font-medium text-foreground">
                {booking.location || "—"}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-background/60 p-3">
            <Users
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Guests</dt>
              <dd className="mt-0.5 truncate font-medium text-foreground">
                {formatNumber(booking.guestCount)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-background/60 p-3">
            <UtensilsCrossed
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Total amount</dt>
              <dd className="mt-0.5 truncate font-medium text-foreground">
                {formatCurrency(booking.totalAmount)}
              </dd>
            </div>
          </div>
        </dl>

        {(href || actions) && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-4">
            {actions}
            {href && (
              <Link
                href={href}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                View details
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
