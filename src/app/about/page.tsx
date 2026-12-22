import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn how CaterPro brings curated catering packages, transparent pricing, and a clear booking flow together for events across Bangladesh.",
};

const values = [
  {
    icon: UtensilsCrossed,
    title: "Curated menus",
    description:
      "Every package brings its dishes, food categories, and catering details together so you know exactly what is on the table.",
  },
  {
    icon: Wallet,
    title: "Transparent pricing",
    description:
      "Packages show a clear per-person price and minimum guest count, with booking totals calculated by the server.",
  },
  {
    icon: CalendarCheck,
    title: "A clear booking flow",
    description:
      "Send a request, follow every status update, and keep event details in one place from planning to completion.",
  },
  {
    icon: ShieldCheck,
    title: "Protected workspaces",
    description:
      "Customers, catering managers, and admins each get a dedicated dashboard so the right people see the right work.",
  },
];

const steps = [
  {
    number: "01",
    title: "Explore packages",
    description:
      "Compare catering options by category, price per person, and minimum guest count.",
  },
  {
    number: "02",
    title: "Send a booking request",
    description:
      "Share your event type, date, venue, guest count, and any special instructions.",
  },
  {
    number: "03",
    title: "Plan with your caterer",
    description:
      "The manager accepts your request and updates the booking as preparation and service progress.",
  },
  {
    number: "04",
    title: "Pay after completion",
    description:
      "There are no advances or partial payments. Full payment is settled only after the event is completed.",
  },
];

const heroHighlights = [
  "No advance or partial payments",
  "Clear booking status updates",
  "Role-based dashboards for every team",
];

const faqs = [
  {
    question: "How do payments work on CaterPro?",
    answer:
      "There are no advances or partial payments. You settle the full booking amount only after your event is marked as completed, and every payment status is tracked from your customer dashboard.",
  },
  {
    question: "Can I compare menus before sending a request?",
    answer:
      "Yes. Browse catering packages by category, price per person, and minimum guest count. Each package page lists its dishes, food categories, and additional details so you know exactly what is included.",
  },
  {
    question: "Who can see my booking details?",
    answer:
      "Only the people who need them. Customers, catering managers, and platform admins each get a dedicated workspace, so you, your caterer, and our support team can follow the event without sharing access with anyone else.",
  },
  {
    question: "What if I have a question before booking?",
    answer:
      "Reach out through our contact page. Share your event date, guest count, and any menu questions, and our team will help you choose the right next step.",
  },
];

export default function AboutPage() {
  return (
    <main className="flex-1 bg-background">
      <section className="border-b border-border bg-secondary/25 py-12 sm:py-16 lg:py-20">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-14">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                About CaterPro
              </p>
              <h1 className="mt-3 font-heading text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
                Making memorable catering feel simple
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                CaterPro brings local catering menus, clear per-person pricing,
                and stress-free booking into one place. Whether you are planning
                a wedding, a corporate lunch, or a family gathering, you can
                compare options and follow every step with confidence.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link href="/packages">
                    Browse packages
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/contact">Talk to our team</Link>
                </Button>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {heroHighlights.map((highlight) => (
                  <li key={highlight} className="flex items-center gap-1.5">
                    <CheckCircle2
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-2 shadow-card">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-accent/40">
                <Image
                  src="/images/hero-catering.jpg"
                  alt="A beautifully arranged catering spread for a celebration"
                  fill
                  sizes="(min-width: 1024px) 44vw, 100vw"
                  className="object-cover"
                  priority
                />
              </div>
              <div className="pointer-events-none absolute bottom-6 left-6 right-6 rounded-2xl border border-border/70 bg-card/95 p-4 shadow-lg backdrop-blur-sm sm:right-auto sm:max-w-xs">
                <div className="flex items-center gap-2 text-primary">
                  <HeartHandshake className="size-5" aria-hidden="true" />
                  <p className="text-xs font-semibold uppercase tracking-[0.16em]">
                    Built for hosts
                  </p>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Thoughtful menus and clear communication, from the first
                  browse to the final plate.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="What guides us"
            title="Clarity at every step of the celebration"
            description="Great catering is about more than food. It is about knowing what is included, what comes next, and who is looking after your event."
            align="center"
          />

          <ul className="mt-10 grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ icon: Icon, title, description }) => (
              <li
                key={title}
                className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-xs"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-heading text-xl font-semibold tracking-tight text-foreground">
                  {title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-secondary/20 py-14 sm:py-20">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
            <div>
              <SectionHeading
                eyebrow="How it works"
                title="From browsing to the big day"
                description="A straightforward path that keeps customers and caterers aligned."
              />
              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary">
                <Sparkles className="size-3.5" aria-hidden="true" />
                No advance or partial payments
              </div>
            </div>

            <ol className="grid auto-rows-fr gap-4 sm:grid-cols-2">
              {steps.map((step) => (
                <li
                  key={step.number}
                  className="rounded-2xl border border-border bg-card p-5 shadow-xs"
                >
                  <p className="font-heading text-3xl font-semibold text-primary/70">
                    {step.number}
                  </p>
                  <h3 className="mt-2 font-heading text-lg font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
            <div>
              <SectionHeading
                eyebrow="Good to know"
                title="Questions hosts ask us"
                description="Straight answers about payments, menus, privacy, and support before you book."
              />
              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary">
                <CircleHelp className="size-3.5" aria-hidden="true" />
                Still curious? We are one message away
              </div>
              <div className="mt-5">
                <Button asChild variant="outline">
                  <Link href="/contact">
                    Ask a question
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>

            <ul className="space-y-3">
              {faqs.map((faq) => (
                <li key={faq.question}>
                  <details className="group rounded-2xl border border-border bg-card px-5 shadow-xs transition-colors open:border-primary/30">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-medium text-foreground outline-none transition-colors marker:hidden hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background [&::-webkit-details-marker]:hidden">
                      <span className="font-heading text-base font-semibold sm:text-lg">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className="size-4 shrink-0 text-primary transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="border-t border-border/70 pb-4 pt-3 text-sm leading-relaxed text-muted-foreground">
                      {faq.answer}
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container>
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-primary-foreground shadow-lg sm:px-10 sm:py-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full border border-primary-foreground/15"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full border border-primary-foreground/10"
            />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">
                  Ready when you are
                </p>
                <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                  Let&apos;s find the right menu for your event
                </h2>
                <p className="mt-3 text-base leading-relaxed text-primary-foreground/85">
                  Explore packages from local caterers and send a booking request
                  in minutes.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg" variant="secondary">
                  <Link href="/packages">
                    Browse packages
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                >
                  <Link href="/register">
                    <CheckCircle2 aria-hidden="true" />
                    Create an account
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}
