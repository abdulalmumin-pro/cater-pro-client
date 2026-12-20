import { Clock, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

type BadgeKind = "booking" | "payment" | "general";

interface StatusBadgeProps {
  status: string;
  kind?: BadgeKind;
  className?: string;
}

type BadgeTone = "warning" | "success" | "danger" | "info" | "neutral";

const toneClasses: Record<BadgeTone, string> = {
  warning: "border-warning/25 bg-warning/10 text-warning",
  success: "border-success/25 bg-success/10 text-success",
  danger: "border-destructive/25 bg-destructive/10 text-destructive",
  info: "border-primary/25 bg-primary/10 text-primary",
  neutral: "border-border bg-muted text-muted-foreground",
};

const dotClasses: Record<BadgeTone, string> = {
  warning: "bg-warning",
  success: "bg-success",
  danger: "bg-destructive",
  info: "bg-primary",
  neutral: "bg-muted-foreground",
};

function resolveTone(status: string, kind: BadgeKind): BadgeTone {
  const normalized = status.trim().toLowerCase();

  if (kind === "payment") {
    return paymentTones[normalized] ?? "neutral";
  }

  if (kind === "general") {
    return generalTones[normalized] ?? "neutral";
  }

  return bookingTones[normalized] ?? "neutral";
}

const bookingTones: Record<string, BadgeTone> = {
  pending: "warning",
  confirmed: "success",
  rejected: "danger",
  cancelled: "danger",
  canceled: "danger",
  preparation: "info",
  "in progress": "info",
  completed: "success",
  active: "success",
  inactive: "neutral",
};

const paymentTones: Record<string, BadgeTone> = {
  unpaid: "neutral",
  pending: "warning",
  paid: "success",
  failed: "danger",
  refunded: "info",
};

const generalTones: Record<string, BadgeTone> = {
  active: "success",
  published: "success",
  inactive: "neutral",
  draft: "neutral",
  featured: "info",
  ...paymentTones,
};

export function StatusBadge({
  status,
  kind = "booking",
  className,
}: StatusBadgeProps) {
  const tone = resolveTone(status, kind);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap",
        toneClasses[tone],
        className,
      )}
    >
      {kind === "payment" ? (
        <CreditCard className="size-3" aria-hidden="true" />
      ) : (
        <span
          className={cn("size-1.5 rounded-full", dotClasses[tone])}
          aria-hidden="true"
        />
      )}
      {status || "Unknown"}
    </span>
  );
}

export function BookingTimelineNote({
  status,
  paymentStatus,
}: {
  status: string;
  paymentStatus?: string;
}) {
  const note =
    status === "Pending"
      ? "Waiting for the catering manager to accept your request."
      : status === "Confirmed"
        ? "Your booking is confirmed. The manager will begin preparation soon."
        : status === "Preparation"
          ? "The kitchen is preparing for your event."
          : status === "In Progress"
            ? "Your event catering is currently in progress."
            : status === "Completed"
              ? paymentStatus === "Paid"
                ? "Service is complete. Payment has been received in full."
                : "Service is complete. Payment is now due in full."
              : status === "Rejected"
                ? "The manager could not accept this booking."
                : status === "Cancelled"
                  ? "This booking was cancelled."
                  : "Track your booking status here.";

  return (
    <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
      <Clock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      {note}
    </p>
  );
}
