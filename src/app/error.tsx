"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

function getErrorDigest(error: unknown): string | null {
  if (!error || typeof error !== "object" || !("digest" in error)) {
    return null;
  }
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" && digest.trim() ? digest.trim() : null;
}

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest = getErrorDigest(error);

  useEffect(() => {
    console.error(error);
    toast.error("Something went wrong", {
      id: "global-error-toast",
      description:
        "An unexpected error interrupted this page. Please try again or head back home.",
    });
  }, [error]);

  return (
    <main className="flex min-h-[60vh] flex-1 items-center justify-center bg-background px-4 py-16 sm:px-6">
      <div
        role="alert"
        className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-destructive/25 bg-card px-6 py-10 text-center shadow-card sm:px-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 size-44 rounded-full bg-destructive/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 size-44 rounded-full bg-primary/10 blur-2xl"
        />

        <div className="relative flex flex-col items-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-1 ring-destructive/20">
            <AlertTriangle className="size-7" aria-hidden="true" />
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-destructive">
            Unexpected error
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Something went wrong
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            We hit an unexpected problem while loading this page. Your data is
            safe&mdash;try again, or head back home to keep browsing.
          </p>

          {digest && (
            <p className="mt-4 rounded-full border border-border bg-background/70 px-3 py-1 font-mono text-[11px] text-muted-foreground">
              Reference: {digest}
            </p>
          )}

          <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Button type="button" size="lg" onClick={() => retry()}>
              <RotateCcw aria-hidden="true" />
              Try again
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/">
                <Home aria-hidden="true" />
                Back to home
              </Link>
            </Button>
          </div>

          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Still stuck?{" "}
            <Link
              href="/contact"
              className="font-semibold text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Contact our team
            </Link>{" "}
            and we&apos;ll help you get back on track.
          </p>
        </div>
      </div>
    </main>
  );
}
