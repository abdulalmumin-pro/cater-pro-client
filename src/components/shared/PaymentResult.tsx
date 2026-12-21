import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PaymentResultVariant = "success" | "fail" | "cancel" | "pending" | "error";

interface PaymentResultProps {
  variant: PaymentResultVariant;
  reference?: string | null;
  eyebrow?: string;
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

const variantConfig = {
  success: {
    icon: CheckCircle2,
    eyebrow: "Payment confirmed",
    title: "Your payment was successful",
    description:
      "Thank you for completing your booking payment. Your transaction has been recorded and your booking will reflect the updated payment status in your dashboard.",
    iconClass: "bg-success/10 text-success ring-success/20",
    panelClass: "border-success/25 bg-success/5",
    primaryLabel: "View my bookings",
    primaryHref: "/dashboard/customer/bookings",
  },
  fail: {
    icon: XCircle,
    eyebrow: "Payment unsuccessful",
    title: "We couldn't complete your payment",
    description:
      "No payment was completed for this attempt. Please check your payment details and try again from your booking, or contact support if the problem continues.",
    iconClass: "bg-destructive/10 text-destructive ring-destructive/20",
    panelClass: "border-destructive/25 bg-destructive/5",
    primaryLabel: "Return to bookings",
    primaryHref: "/dashboard/customer/bookings",
  },
  cancel: {
    icon: Ban,
    eyebrow: "Payment cancelled",
    title: "Payment was cancelled",
    description:
      "You left the payment process before it finished, so no charge was made. You can return to your booking whenever you are ready to complete payment.",
    iconClass: "bg-warning/10 text-warning ring-warning/20",
    panelClass: "border-warning/25 bg-warning/5",
    primaryLabel: "Return to bookings",
    primaryHref: "/dashboard/customer/bookings",
  },
  pending: {
    icon: Clock3,
    eyebrow: "Awaiting confirmation",
    title: "Your payment is still pending",
    description:
      "The payment gateway has not confirmed this transaction as completed yet. We will not mark it as successful until the backend confirms a Paid status. You can check again shortly or review your bookings.",
    iconClass: "bg-warning/10 text-warning ring-warning/20",
    panelClass: "border-warning/25 bg-warning/5",
    primaryLabel: "View my bookings",
    primaryHref: "/dashboard/customer/bookings",
  },
  error: {
    icon: AlertTriangle,
    eyebrow: "Verification failed",
    title: "We couldn't verify your payment",
    description:
      "We were unable to confirm this transaction with the payment server, so it has not been marked as successful. Please retry verification or check your bookings before trying again.",
    iconClass: "bg-destructive/10 text-destructive ring-destructive/20",
    panelClass: "border-destructive/25 bg-destructive/5",
    primaryLabel: "View my bookings",
    primaryHref: "/dashboard/customer/bookings",
  },
} as const;

export function PaymentResult({
  variant,
  reference,
  eyebrow,
  title,
  description,
  onRetry,
  retryLabel = "Retry verification",
}: PaymentResultProps) {
  const config = variantConfig[variant];
  const Icon = config.icon;
  const displayEyebrow = eyebrow ?? config.eyebrow;
  const displayTitle = title ?? config.title;
  const displayDescription = description ?? config.description;

  return (
    <main className="flex-1 bg-background py-12 sm:py-16 lg:py-20">
      <Container size="narrow">
        <section
          className={cn(
            "rounded-3xl border p-6 shadow-card sm:p-10",
            config.panelClass,
          )}
        >
          <div className="flex flex-col items-center text-center">
            <span
              className={cn(
                "flex size-20 items-center justify-center rounded-full ring-1",
                config.iconClass,
              )}
            >
              <Icon className="size-10" aria-hidden="true" />
            </span>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              {displayEyebrow}
            </p>
            <h1 className="mt-2 font-heading text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              {displayTitle}
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
              {displayDescription}
            </p>

            {reference && (
              <p className="mt-5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
                Reference:{" "}
                <span className="font-semibold text-foreground">
                  {reference}
                </span>
              </p>
            )}

            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg">
                <Link href={config.primaryHref}>
                  <LayoutDashboard aria-hidden="true" />
                  {config.primaryLabel}
                </Link>
              </Button>
              {onRetry ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={onRetry}
                >
                  <RotateCcw aria-hidden="true" />
                  {retryLabel}
                </Button>
              ) : (
                <Button asChild variant="outline" size="lg">
                  <Link href="/packages">
                    Browse packages
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              )}
            </div>

            <p className="mt-6 flex items-start justify-center gap-2 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              CaterPro never asks for advance or partial payments. Full payment
              is only collected after a booking is marked Completed.
            </p>
          </div>
        </section>
      </Container>
    </main>
  );
}
