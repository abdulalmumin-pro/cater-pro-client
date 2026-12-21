import { ShieldCheck } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { Spinner } from "@/components/shared/Spinner";

export function PaymentVerifying() {
  return (
    <main className="flex-1 bg-background py-12 sm:py-16 lg:py-20">
      <Container size="narrow">
        <section
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="rounded-3xl border border-border bg-card p-6 shadow-card sm:p-10"
        >
          <div className="flex flex-col items-center text-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
              <Spinner size="lg" label="Verifying payment" />
            </span>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              Secure verification
            </p>
            <h1 className="mt-2 font-heading text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              Verifying your payment...
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
              Please wait while we confirm this transaction with the payment
              gateway. This usually takes only a moment.
            </p>

            <p className="mt-6 flex items-start justify-center gap-2 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              We only mark a payment as successful after the backend confirms
              it as Paid.
            </p>
          </div>
        </section>
      </Container>
    </main>
  );
}
