"use client";

import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ArrowRight,
  CircleCheck,
  HeartHandshake,
  Store,
} from "lucide-react";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";

const partnerPoints = [
  "Reach new customers planning events",
  "Showcase your menus and packages",
  "Manage bookings in one dashboard",
];

const sectionVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: "easeOut" },
  },
};

export function PartnerCta() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="partner"
      aria-label="Become a catering partner"
      className="scroll-mt-24 bg-background py-16 sm:py-20 lg:py-24"
    >
      <Container>
        <motion.div
          variants={sectionVariants}
          initial={prefersReducedMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-primary-foreground shadow-lg sm:px-10 sm:py-14 lg:px-16 lg:py-16"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border border-primary-foreground/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-16 size-80 rounded-full border border-primary-foreground/10"
          />

          <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em]">
                <HeartHandshake className="size-3.5" aria-hidden="true" />
                For catering partners
              </span>

              <h2 className="mt-5 max-w-2xl font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Share your food. Grow your catering business.
              </h2>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-primary-foreground/85">
                Join CaterPro as a catering partner, put your signature menus
                in front of ready-to-book customers, and manage every event
                from one place.
              </p>

              <ul className="mt-7 grid gap-2.5 text-sm text-primary-foreground/90 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {partnerPoints.map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <CircleCheck
                      className="size-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Button
                asChild
                size="lg"
                className="bg-background text-foreground hover:bg-background/90 active:bg-background/80"
              >
                <Link href="/contact">
                  Become a Catering Partner
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/35 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link href="/contact">
                  <Store aria-hidden="true" />
                  Talk to our team
                </Link>
              </Button>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
