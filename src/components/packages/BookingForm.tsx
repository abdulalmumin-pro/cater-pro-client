"use client";

import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CalendarDays, Info } from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface BookingFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageId: string;
  packageName: string;
  pricePerPerson: number | null;
  minGuests: number | null;
}

const priceFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

const guestFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

function formatPrice(value: number) {
  return priceFormatter.format(value);
}

function toMinimumGuests(minGuests: number | null) {
  if (typeof minGuests === "number" && Number.isFinite(minGuests)) {
    return Math.max(1, Math.ceil(minGuests));
  }
  return 1;
}

function getTomorrowDateValue() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createBookingSchema(minimumGuests: number) {
  return z.object({
    eventType: z
      .string()
      .trim()
      .min(1, "Event type is required")
      .max(100, "Event type must be at most 100 characters"),
    eventDate: z
      .string()
      .trim()
      .min(1, "Event date is required")
      .refine((value) => {
        const date = new Date(`${value}T00:00:00`);
        return !Number.isNaN(date.getTime()) && date.getTime() > Date.now();
      }, "Event date must be in the future"),
    location: z
      .string()
      .trim()
      .min(1, "Location is required")
      .max(300, "Location must be at most 300 characters"),
    guestCount: z
      .string()
      .trim()
      .min(1, "Guest count is required")
      .refine((value) => /^\d+$/.test(value), "Enter a whole number of guests")
      .refine(
        (value) => Number(value) > 0,
        "Guest count must be greater than 0",
      )
      .refine(
        (value) => Number(value) >= minimumGuests,
        `This package requires at least ${minimumGuests} guests`,
      ),
    specialInstructions: z
      .string()
      .trim()
      .max(2000, "Special instructions must be at most 2000 characters"),
  });
}

type BookingFormValues = z.infer<ReturnType<typeof createBookingSchema>>;

export function BookingForm({
  open,
  onOpenChange,
  packageId,
  packageName,
  pricePerPerson,
  minGuests,
}: BookingFormProps) {
  const minimumGuests = toMinimumGuests(minGuests);
  const minimumDate = useMemo(() => getTomorrowDateValue(), []);

  const schema = useMemo(
    () => createBookingSchema(minimumGuests),
    [minimumGuests],
  );

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      eventType: "",
      eventDate: "",
      location: "",
      guestCount: String(minimumGuests),
      specialInstructions: "",
    },
    mode: "onTouched",
  });

  const guestCountValue = useWatch({ control, name: "guestCount" });
  const parsedGuests = Number(String(guestCountValue ?? "").trim());
  const hasValidGuestInput =
    /^\d+$/.test(String(guestCountValue ?? "").trim()) &&
    Number.isFinite(parsedGuests) &&
    parsedGuests > 0;
  const price =
    typeof pricePerPerson === "number" && Number.isFinite(pricePerPerson)
      ? pricePerPerson
      : null;
  const estimatedTotal =
    price !== null && hasValidGuestInput ? parsedGuests * price : null;

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      reset();
    }
    onOpenChange(nextOpen);
  }

  async function onSubmit(values: BookingFormValues) {
    try {
      const eventDate = new Date(`${values.eventDate}T00:00:00`);
      const payload = {
        packageId,
        eventType: values.eventType.trim(),
        eventDate: eventDate.toISOString(),
        location: values.location.trim(),
        guestCount: Number(values.guestCount),
        specialInstructions: values.specialInstructions.trim(),
      };

      await api.post("/bookings", payload);
      toast.success("Booking request sent", {
        description: `We've shared your request for ${packageName} with the caterer.`,
      });
      reset();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to submit your booking request. Please try again.",
      );
    }
  }

  const specialInstructionsError = errors.specialInstructions?.message;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Book this package
          </p>
          <DialogTitle className="text-xl sm:text-2xl">{packageName}</DialogTitle>
          <DialogDescription>
            Share your event details and the caterer will review your booking
            request.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          aria-busy={isSubmitting}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="booking-event-type"
              label="Event type"
              placeholder="e.g. Wedding reception"
              autoComplete="off"
              error={errors.eventType?.message}
              disabled={isSubmitting}
              {...register("eventType")}
            />

            <FormField
              id="booking-event-date"
              type="date"
              label="Event date"
              min={minimumDate}
              error={errors.eventDate?.message}
              hint="Choose a future date for your event."
              disabled={isSubmitting}
              {...register("eventDate")}
            />
          </div>

          <FormField
            id="booking-location"
            label="Venue or location"
            placeholder="e.g. Gulshan Community Center, Dhaka"
            autoComplete="off"
            error={errors.location?.message}
            disabled={isSubmitting}
            {...register("location")}
          />

          <FormField
            id="booking-guest-count"
            type="number"
            inputMode="numeric"
            label="Number of guests"
            min={minimumGuests}
            step={1}
            placeholder={`At least ${minimumGuests}`}
            error={errors.guestCount?.message}
            hint={
              minGuests
                ? `This package requires at least ${guestFormatter.format(minimumGuests)} guests.`
                : "Enter the total number of guests attending."
            }
            disabled={isSubmitting}
            {...register("guestCount")}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="booking-special-instructions"
              className="block text-sm font-medium text-foreground"
            >
              Special instructions{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <textarea
              id="booking-special-instructions"
              rows={3}
              placeholder="Dietary requirements, serving time, or setup notes..."
              aria-invalid={specialInstructionsError ? true : undefined}
              aria-describedby={
                specialInstructionsError
                  ? "booking-special-instructions-error"
                  : undefined
              }
              disabled={isSubmitting}
              className={cn(
                "w-full resize-y rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60",
                specialInstructionsError &&
                  "border-destructive focus:border-destructive focus:ring-destructive/20",
              )}
              {...register("specialInstructions")}
            />
            {specialInstructionsError && (
              <p
                id="booking-special-instructions-error"
                role="alert"
                className="text-sm font-medium text-destructive"
              >
                {specialInstructionsError}
              </p>
            )}
          </div>

          <div
            aria-live="polite"
            className="rounded-xl border border-primary/20 bg-primary/5 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                  Booking total
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-muted-foreground">
                  {price !== null ? (
                    <>
                      <span>৳{formatPrice(price)}</span>
                      <span aria-hidden="true">&times;</span>
                      <span>
                        {hasValidGuestInput
                          ? `${guestFormatter.format(parsedGuests)} guests`
                          : "guests"}
                      </span>
                    </>
                  ) : (
                    "Pricing is confirmed by the caterer."
                  )}
                </p>
              </div>

              {price !== null && (
                <p className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                  {estimatedTotal !== null
                    ? `৳${formatPrice(estimatedTotal)}`
                    : "৳—"}
                </p>
              )}
            </div>

            <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
              <Info
                className="mt-0.5 size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              The server calculates the fixed total from this package&apos;s
              price per person multiplied by your guest count. Booking prices
              are not negotiable.
            </p>
          </div>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <Spinner size="sm" className="text-primary-foreground" />
              ) : (
                <CalendarDays aria-hidden="true" />
              )}
              {isSubmitting ? "Sending request..." : "Send booking request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
