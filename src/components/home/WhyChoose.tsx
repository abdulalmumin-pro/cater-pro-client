"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  CalendarCheck,
  ShieldCheck,
  UtensilsCrossed,
  Wallet,
  BadgeCheck,
} from "lucide-react";
import { Container } from "@/components/shared/Container";
import { cn } from "@/lib/utils";

const benefits = [
  {
    icon: Wallet,
    title: "Transparent per-person pricing",
    description:
      "Compare clear package prices up front, with no hidden charges or surprise quotes.",
  },
  {
    icon: ShieldCheck,
    title: "Trusted local caterers",
    description:
      "Discover reliable catering partners known for dependable service and great food.",
  },
  {
    icon: UtensilsCrossed,
    title: "Menus for every occasion",
    description:
      "From intimate gatherings to grand celebrations, find packages that fit your event.",
  },
  {
    icon: CalendarCheck,
    title: "Bookings in one place",
    description:
      "Track requests, confirmations, and event details without endless back-and-forth.",
  },
  {
    icon: BadgeCheck,
    title: "Pay only after completion",
    description:
      "Full payment unlocks once your event is completed, so you can book with confidence.",
  },
];

const headingVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const listVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.07,
    },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
};

export function WhyChoose() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-label="Why choose CaterPro"
      className="bg-foreground text-background"
    >
      <Container className="py-16 sm:py-20 lg:py-24">
        <motion.div
          variants={headingVariants}
          initial={prefersReducedMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Why choose CaterPro
          </p>
          <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-background sm:text-4xl">
            Catering you can book with confidence
          </h2>
          <p className="mt-4 text-base leading-relaxed text-background/70">
            We bring clarity to every part of the catering experience, from the
            first menu comparison to the final payment.
          </p>
        </motion.div>

        <motion.ul
          variants={listVariants}
          initial={prefersReducedMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.1 }}
          className="mt-12 grid auto-rows-fr gap-5 md:grid-cols-2 lg:grid-cols-6"
        >
          {benefits.map(({ icon: Icon, title, description }, index) => (
            <motion.li
              key={title}
              variants={cardVariants}
              className={cn(
                "h-full",
                index < 2 ? "lg:col-span-3" : "lg:col-span-2",
              )}
            >
              <article className="flex h-full flex-col rounded-2xl border border-background/10 bg-background/[0.06] p-6 transition-colors duration-200 hover:border-primary/70 hover:bg-background/[0.09]">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-semibold tracking-tight text-background">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-background/70">
                  {description}
                </p>
              </article>
            </motion.li>
          ))}
        </motion.ul>
      </Container>
    </section>
  );
}
