import type { ReactNode } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ShieldCheck,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { Container } from "@/components/shared/Container";

const highlights = [
  {
    icon: UtensilsCrossed,
    title: "Curated catering packages",
    description: "Compare menus and transparent per-person pricing.",
  },
  {
    icon: CalendarCheck,
    title: "Book events with clarity",
    description: "Follow every booking from request to completed service.",
  },
  {
    icon: Wallet,
    title: "Pay only after completion",
    description: "Full payment is unlocked once your event is completed.",
  },
  {
    icon: ShieldCheck,
    title: "Protected by verified accounts",
    description: "Role-based access keeps customer and team spaces separate.",
  },
];

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main className="relative flex min-h-[100dvh] flex-1 flex-col overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -top-28 size-80 rounded-full border border-accent bg-accent/35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -left-24 size-96 rounded-full border border-secondary bg-secondary/50"
      />

      <Container className="relative flex flex-1 flex-col justify-center py-10 sm:py-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
          <aside className="hidden lg:block">
            <div className="relative overflow-hidden rounded-3xl bg-primary p-10 text-primary-foreground shadow-lg xl:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full border border-primary-foreground/15"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full border border-primary-foreground/10"
              />

              <Link
                href="/"
                className="relative inline-flex items-center gap-3 rounded-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70 focus-visible:ring-offset-4 focus-visible:ring-offset-primary"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary-foreground text-primary">
                  <UtensilsCrossed className="size-5" aria-hidden="true" />
                </span>
                <span className="font-heading text-2xl font-semibold tracking-tight">
                  CaterPro
                </span>
              </Link>

              <div className="relative mt-14 max-w-lg">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground">
                  Catering, simplified
                </p>
                <h2 className="mt-3 font-heading text-4xl font-semibold leading-tight xl:text-5xl">
                  Memorable events start with the right menu.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-primary-foreground/90">
                  Discover trusted catering packages, book with confidence, and
                  keep every detail of your event in one place.
                </p>
              </div>

              <ul className="relative mt-10 grid gap-5 sm:grid-cols-2">
                {highlights.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-foreground/15 text-primary-foreground">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold">{title}</p>
                      <p className="text-xs leading-relaxed text-primary-foreground/90">
                        {description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <section className="mx-auto w-full max-w-md lg:max-w-none">
            <Link
              href="/"
              className="mb-6 inline-flex items-center gap-3 rounded-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 lg:hidden"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <UtensilsCrossed className="size-5" aria-hidden="true" />
              </span>
              <span className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                CaterPro
              </span>
            </Link>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
              <div className="mb-6 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  {eyebrow}
                </p>
                <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground">
                  {title}
                </h1>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
              {children}
            </div>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              {footer}
            </p>
          </section>
        </div>
      </Container>
    </main>
  );
}
