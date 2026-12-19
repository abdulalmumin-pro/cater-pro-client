"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  FileText,
  MapPin,
  ReceiptText,
  Users,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import {
  BookingTimelineNote,
  StatusBadge,
} from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api";
import {
  extractApiRecord,
  getApiErrorMessage,
} from "@/lib/data";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import { normalizeBooking } from "@/lib/normalizers";
import type { Booking } from "@/types";

interface CustomerBookingDetailsProps {
  bookingId: string;
}

type DetailState =
  | { status: "loading" }
  | { status: "success"; booking: Booking }
  | { status: "error"; message: string; notFound: boolean };

function DetailsSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading booking details" aria-busy="true">
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-52 w-full rounded-2xl" />
    </div>
  );
}

export function CustomerBookingDetails({
  bookingId,
}: CustomerBookingDetailsProps) {
  const [state, setState] = useState<DetailState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [cancelOpen, setCancelOpen] = useState(false);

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
      await api.patch(
        `/bookings/${encodeURIComponent(bookingId)}/cancel`,
      );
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
          title={state.notFound ? "Booking not found" : "We couldn't load this booking"}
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
              <BookingTimelineNote status={booking.status} />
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
                <dt className="text-xs text-muted-foreground">Venue or location</dt>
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
                <ReceiptText className="size-4 text-primary" aria-hidden="true" />
                Total amount
              </dt>
              <dd className="font-heading text-xl font-semibold text-foreground">
                {formatCurrency(booking.totalAmount)}
              </dd>
            </div>
          </dl>

          <p className="mt-4 rounded-xl border border-border bg-background/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
            The total is calculated by the server from your package&apos;s
            per-person price and guest count. Full payment is due only after
            the booking status becomes Completed.
          </p>
        </section>
      </div>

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
                <UtensilsCrossed className="size-4 text-primary" aria-hidden="true" />
                Menu items ({snapshot.menuItems.length})
              </h3>

              {snapshot.menuItems.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm text-muted-foreground">
                  No menu items were included in this package snapshot.
                </p>
              ) : (
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {snapshot.menuItems.map((item, index) => (
                    <li
                      key={item._id ?? `${item.name}-${index}`}
                      className="rounded-xl border border-border bg-background/60 p-4"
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
    </div>
  );
}
