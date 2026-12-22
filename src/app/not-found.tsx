import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Home,
  Mail,
  SearchX,
  UtensilsCrossed,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found",
  description:
    "The page you are looking for could not be found. Head back to CaterPro to browse catering packages or get in touch with our team.",
};

const helpfulLinks = [
  {
    href: "/packages",
    label: "Browse catering packages",
    description: "Compare menus, per-person prices, and minimum guest counts.",
    icon: UtensilsCrossed,
  },
  {
    href: "/about",
    label: "Learn about CaterPro",
    description: "See how our values and booking flow bring events together.",
    icon: BookOpen,
  },
  {
    href: "/contact",
    label: "Contact our team",
    description: "Ask a question about a package, booking, or your event.",
    icon: Mail,
  },
];

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-1 items-center justify-center bg-background px-4 py-16 sm:px-6">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-border bg-card px-6 py-10 text-center shadow-card sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 size-56 rounded-full bg-accent/40 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 size-56 rounded-full bg-primary/10 blur-2xl"
        />

        <div className="relative flex flex-col items-center">
          <div className="relative mb-6 flex size-20 items-center justify-center rounded-3xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <UtensilsCrossed className="size-9" aria-hidden="true" />
            <span className="absolute -right-2 -bottom-2 flex size-8 items-center justify-center rounded-full border border-border bg-card text-primary shadow-xs">
              <SearchX className="size-4" aria-hidden="true" />
            </span>
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Error 404
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            This page isn&apos;t on the menu
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            The page you are looking for doesn&apos;t exist or may have been
            moved. Let&apos;s get you back to planning your perfect event.
          </p>

          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Home className="size-4" aria-hidden="true" />
              Back to home
            </Link>

            <Link
              href="/packages"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Browse packages
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 w-full border-t border-border/70 pt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Helpful places to look instead
            </p>
            <ul className="mt-4 grid gap-3 text-left sm:grid-cols-3">
              {helpfulLinks.map(({ href, label, description, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group flex h-full flex-col gap-1.5 rounded-2xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/30 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="mt-1 text-sm font-semibold text-foreground group-hover:text-primary">
                      {label}
                    </span>
                    <span className="text-xs leading-relaxed text-muted-foreground">
                      {description}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
