import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Home, UtensilsCrossed } from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found | CaterPro",
};

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-background px-6 py-16">
      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
          <UtensilsCrossed className="h-9 w-9" aria-hidden="true" />
        </div>

        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          Error 404
        </p>

        <h1 className="mt-2 font-heading text-3xl font-semibold text-foreground sm:text-4xl">
          This page isn&apos;t on the menu
        </h1>

        <p className="mt-3 text-muted-foreground">
          The page you are looking for doesn&apos;t exist or may have been moved.
          Let&apos;s get you back to planning your perfect event.
        </p>

        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>

          <Link
            href="/packages"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Browse catering packages
          </Link>
        </div>
      </div>
    </main>
  );
}