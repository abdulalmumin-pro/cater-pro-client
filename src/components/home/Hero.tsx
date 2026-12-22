"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ArrowRight,
  CalendarCheck,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.09,
      delayChildren: 0.05,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const imageVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.65, ease: "easeOut", delay: 0.12 },
  },
};

const highlights = [
  { icon: CalendarCheck, label: "Clear, easy booking" },
  { icon: ShieldCheck, label: "Vetted local caterers" },
  { icon: UtensilsCrossed, label: "Menus for every occasion" },
];

export function Hero() {
  const prefersReducedMotion = useReducedMotion();
  const initial = prefersReducedMotion ? false : "hidden";

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-background"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-12 size-72 rounded-full border border-accent bg-accent/35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 size-80 rounded-full border border-secondary bg-secondary/45"
      />

      <Container className="relative py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
          <motion.div
            variants={containerVariants}
            initial={initial}
            animate="show"
          >
            <motion.div
              variants={itemVariants}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-primary shadow-xs"
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              Catering, simplified
            </motion.div>

            <motion.h1
              id="hero-heading"
              variants={itemVariants}
              className="mt-5 max-w-2xl font-heading text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              Unforgettable gatherings start with the{" "}
              <span className="text-primary">right menu.</span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Discover curated catering packages for weddings, corporate
              events, and celebrations. Compare menus, book with confidence,
              and pay only after the service is complete.
            </motion.p>

            <motion.div
              variants={itemVariants}
              className="mt-8 flex flex-col gap-3 sm:flex-row"
            >
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/packages">
                  Explore Catering Services
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="w-full sm:w-auto"
              >
                <Link href="#partner">Become a Catering Partner</Link>
              </Button>
            </motion.div>

            <motion.ul
              variants={itemVariants}
              aria-label="Why book with CaterPro"
              className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground"
            >
              {highlights.map(({ icon: Icon, label }) => (
                <li key={label} className="inline-flex items-center gap-2">
                  <Icon
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  {label}
                </li>
              ))}
            </motion.ul>
          </motion.div>

          <motion.div
            variants={imageVariants}
            initial={initial}
            animate="show"
            className="relative mx-auto w-full max-w-xl lg:max-w-none"
          >
            <div
              aria-hidden="true"
              className="absolute -left-4 -top-4 hidden h-full w-full rounded-3xl border border-primary/20 sm:block"
            />
            <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-2 shadow-xl">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-accent/50">
                <Image
                  src="/images/hero-catering.jpg"
                  alt="A freshly prepared catering buffet with salads, pastries, and warm dishes arranged for an event"
                  fill
                  priority
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-card backdrop-blur-sm sm:right-auto sm:max-w-xs">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <UtensilsCrossed className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Fresh menus, beautifully catered
                </p>
                <p className="text-xs text-muted-foreground">
                  Made for every kind of occasion
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
