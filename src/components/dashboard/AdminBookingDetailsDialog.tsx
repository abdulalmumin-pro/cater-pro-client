"use client";

import {
  CalendarDays,
  CreditCard,
  MapPin,
  ReceiptText,
  Users,
  UtensilsCrossed,
} from "lucide-react";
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
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { AdminBooking } from "@/types/admin";

const timestampFormat: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

interface AdminBookingDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: AdminBooking | null;
  title?: string;
}

export function AdminBookingDetailsDialog({
  open,
  onOpenChange,
  booking,
  title = "Booking details",
}: AdminBookingDetailsDialogProps) {
  const packageName =
    booking?.packageSnapshot?.name ?? booking?.packageName ?? "Catering package";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{title}</DialogTitle>
          <DialogDescription>
            {booking
              ? `Booking, event, and payment record for ${booking.eventType}.`
              : "Booking record."}
          </DialogDescription>
        </DialogHeader>

        {booking && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  Total amount
                </p>
                <p className="mt-1 font-heading text-3xl font-semibold tracking-tight text-foreground">
                  {formatCurrency(booking.totalAmount)}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={booking.status} />
                <StatusBadge status={booking.paymentStatus} kind="payment" />
              </div>
            </div>

            <dl className="grid gap-x-4 gap-y-3 rounded-xl border border-border bg-background/60 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Booking ID
                </dt>
                <dd className="mt-0.5 font-mono text-xs break-all text-foreground">
                  {booking.bookingId || booking._id}
                </dd>
              </div>
              {booking.transactionId !== undefined && (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Transaction ID
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs break-all text-foreground">
                    {booking.transactionId || "Not started"}
                  </dd>
                </div>
              )}
              {booking.paymentMethod && (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Payment method
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {booking.paymentMethod}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Package
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {packageName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Customer
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {booking.customerName || "Customer"}
                </dd>
                <dd className="text-xs break-all text-muted-foreground">
                  {booking.customerEmail || booking.customerId || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Manager
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {booking.managerBusinessName ||
                    booking.managerName ||
                    "Unassigned manager"}
                </dd>
                {booking.managerBusinessName && booking.managerName && (
                  <dd className="text-xs text-muted-foreground">
                    {booking.managerName}
                  </dd>
                )}
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  Event date
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDate(booking.eventDate)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Venue
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {booking.location || "Venue not set"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Users className="size-3.5" aria-hidden="true" />
                  Guests
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatNumber(booking.guestCount)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <UtensilsCrossed className="size-3.5" aria-hidden="true" />
                  Event type
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {booking.eventType}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Booking created
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDate(booking.createdAt, timestampFormat)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Last updated
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDate(booking.updatedAt, timestampFormat)}
                </dd>
              </div>
              {booking.packageSnapshot && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Package snapshot
                  </dt>
                  <dd className="mt-1 text-muted-foreground">
                    {formatCurrency(booking.packageSnapshot.pricePerPerson)} per
                    person · minimum{" "}
                    {formatNumber(booking.packageSnapshot.minGuests)} guests ·{" "}
                    {formatNumber(booking.packageSnapshot.menuItems.length)}{" "}
                    menu item
                    {booking.packageSnapshot.menuItems.length === 1 ? "" : "s"}
                  </dd>
                </div>
              )}
            </dl>

            {booking.specialInstructions && (
              <div className="rounded-xl border border-border bg-background/60 p-3.5 text-sm">
                <p className="text-xs font-medium text-muted-foreground">
                  Special instructions
                </p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {booking.specialInstructions}
                </p>
              </div>
            )}

            <section>
              <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
                <CreditCard className="size-4 text-primary" aria-hidden="true" />
                Payment history ({booking.paymentHistory?.length ?? 0})
              </h3>
              {!booking.paymentHistory ||
              booking.paymentHistory.length === 0 ? (
                <p className="mt-2 flex items-start gap-2 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm text-muted-foreground">
                  <ReceiptText
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  No payment transactions have been recorded for this booking
                  yet. Its current payment status is {booking.paymentStatus}.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border/70 rounded-xl border border-border bg-background/50">
                  {booking.paymentHistory.map((payment, index) => (
                    <li
                      key={payment._id ?? `${payment.transactionId ?? "payment"}-${index}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                          {formatCurrency(payment.amount)}
                          <span className="ml-1.5 font-normal text-muted-foreground">
                            via {payment.method}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {payment.transactionId
                            ? `Txn ${payment.transactionId} · `
                            : ""}
                          {formatDate(
                            payment.paidAt ?? payment.createdAt,
                            timestampFormat,
                          )}
                        </p>
                      </div>
                      <StatusBadge status={payment.status} kind="payment" />
                    </li>
                  ))}
                </ul>
              )}
            </section>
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
  );
}
