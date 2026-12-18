"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  CalendarPlus,
  ClipboardCheck,
  PartyPopper,
  Search,
} from "lucide-react";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";

const steps = [
  {
    icon: Search,
    title: "Browse & compare",
    description:
      "Explore catering packages and compare menus, per-person pricing, and minimum guest counts.",
  },
  {
    icon: CalendarPlus,
    title: "Send a booking request",
    description:
      "Pick your event date, share your guest count, and submit your booking request in minutes.",
  },
  {
    icon: ClipboardCheck,
    title: "Get caterer confirmation",
    description:
      "Your catering manager reviews availability and confirms the details for your event.",
  },
  {
    icon: PartyPopper,
    title: "Enjoy now, pay after",
    description:
      "Once the event is completed, submit your full payment securely through CaterPro.",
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
      staggerChildren: 0.08,
    },
  },
};

const stepVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
};

export function HowItWorks() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-label="How CaterPro works"
      className="border-y border-border bg-card py-16 sm:py-20 lg:py-24"
    >
      <Container>
        <motion.div
          variants={headingVariants}
          initial={prefersReducedMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
        >
          <SectionHeading
            eyebrow="Simple by design"
            title="How CaterPro works"
            description="From browsing menus to paying after your event, every step is clear and straightforward."
            align="center"
            className="mx-auto items-center"
          />
        </motion.div>

        <motion.ol
          variants={listVariants}
          initial={prefersReducedMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          className="mt-12 grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {steps.map(({ icon: Icon, title, description }, index) => (
            <motion.li
              key={title}
              variants={stepVariants}
              className="h-full"
            >
              <article className="flex h-full flex-col rounded-2xl border border-border bg-background p-6 shadow-xs">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-heading text-3xl font-semibold text-muted-foreground/35"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-5 font-heading text-xl font-semibold tracking-tight text-foreground">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </article>
            </motion.li>
          ))}
        </motion.ol>
      </Container>
    </section>
  );
}
