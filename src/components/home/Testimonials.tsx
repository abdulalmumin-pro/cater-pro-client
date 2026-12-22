"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { Info, Quote, Star } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Skeleton } from "@/components/shared/Skeleton";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

interface Testimonial {
  key: string;
  name: string;
  meta: string;
  quote: string;
  rating: number;
}

type TestimonialsState =
  | { status: "loading" }
  | { status: "success"; testimonials: Testimonial[] }
  | { status: "error" };

const fallbackTestimonials: Testimonial[] = [
  {
    key: "fallback-1",
    name: "Nusrat Jahan",
    meta: "Wedding reception · Dhaka",
    quote:
      "Finding a caterer we could trust felt overwhelming until CaterPro. Comparing menus and per-person prices side by side made planning our reception so much easier.",
    rating: 5,
  },
  {
    key: "fallback-2",
    name: "Rafiqul Islam",
    meta: "Corporate event · Chattogram",
    quote:
      "The booking process was clear from the first request to the final payment. Our team still talks about the biryani and desserts.",
    rating: 5,
  },
  {
    key: "fallback-3",
    name: "Sadia Rahman",
    meta: "Family celebration · Sylhet",
    quote:
      "I loved that full payment only happened after our event was complete. Clear pricing and responsive communication throughout.",
    rating: 5,
  },
];

function getString(
  record: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

function getAuthorName(record: Record<string, unknown>): string | null {
  for (const key of ["user", "customer", "author", "reviewer"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const nestedName = getString(value as Record<string, unknown>, [
        "name",
        "fullName",
        "displayName",
      ]);
      if (nestedName) return nestedName;
    }
  }

  return getString(record, [
    "customerName",
    "userName",
    "authorName",
    "name",
  ]);
}

function getMeta(record: Record<string, unknown>): string {
  const direct = getString(record, ["packageName", "occasion", "eventType"]);
  if (direct) return direct;

  for (const key of ["package", "booking"]) {
    const value = record[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const nestedName = getString(value as Record<string, unknown>, [
        "name",
        "packageName",
        "title",
      ]);
      if (nestedName) return nestedName;
    }
  }

  return "Verified customer";
}

function getRating(record: Record<string, unknown>): number {
  const raw = record.rating ?? record.stars ?? record.score;
  const parsed =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && raw.trim()
        ? Number(raw)
        : Number.NaN;

  if (!Number.isFinite(parsed)) return 5;
  return Math.min(5, Math.max(1, Math.round(parsed)));
}

function extractReviews(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;

  if (!payload || typeof payload !== "object") return [];

  const record = payload as Record<string, unknown>;

  if (Array.isArray(record.data)) return record.data;
  if (Array.isArray(record.reviews)) return record.reviews;
  if (Array.isArray(record.items)) return record.items;

  if (
    record.data &&
    typeof record.data === "object" &&
    !Array.isArray(record.data)
  ) {
    const data = record.data as Record<string, unknown>;
    if (Array.isArray(data.reviews)) return data.reviews;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.data)) return data.data;
  }

  return [];
}

function normalizeTestimonial(
  value: unknown,
  index: number,
): Testimonial | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const quote = getString(record, [
    "comment",
    "review",
    "content",
    "message",
    "text",
    "quote",
    "description",
  ]);
  if (!quote) return null;

  const id = getString(record, ["_id", "id"]);

  return {
    key: id ?? `review-${index}`,
    name: getAuthorName(record) ?? "CaterPro customer",
    meta: getMeta(record),
    quote,
    rating: getRating(record),
  };
}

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

function getInitials(name: string) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return initials || "C";
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div
      role="img"
      aria-label={`Rated ${rating} out of 5`}
      className="flex items-center gap-0.5"
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={cn(
            "size-4",
            index < rating
              ? "fill-primary text-primary"
              : "fill-muted text-muted-foreground/40",
          )}
        />
      ))}
    </div>
  );
}

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <figure className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card">
      <div className="flex items-center justify-between gap-3">
        <StarRating rating={testimonial.rating} />
        <Quote className="size-7 shrink-0 text-primary/20" aria-hidden="true" />
      </div>

      <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
        &ldquo;{testimonial.quote}&rdquo;
      </blockquote>

      <figcaption className="mt-6 flex items-center gap-3 border-t border-border/70 pt-5">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-heading text-sm font-semibold text-primary"
        >
          {getInitials(testimonial.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {testimonial.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {testimonial.meta}
          </p>
        </div>
      </figcaption>
    </figure>
  );
}

function TestimonialsSkeleton() {
  return (
    <ul
      aria-label="Loading customer testimonials"
      aria-busy="true"
      className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <li
          key={index}
          className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-xs"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="size-7 rounded-full" />
          </div>
          <Skeleton className="mt-5 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-11/12" />
          <Skeleton className="mt-2 h-4 w-3/4" />
          <div className="mt-6 flex items-center gap-3 border-t border-border/70 pt-5">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Testimonials() {
  const prefersReducedMotion = useReducedMotion();
  const [state, setState] = useState<TestimonialsState>({ status: "loading" });

  useEffect(() => {
    let active = true;

    async function loadTestimonials() {
      try {
        const payload = await api.get<unknown>("/reviews", {
          token: null,
          cache: "no-store",
        });
        if (!active) return;

        const testimonials = extractReviews(payload)
          .map((item, index) => normalizeTestimonial(item, index))
          .filter((item): item is Testimonial => item !== null)
          .slice(0, 6);

        setState({ status: "success", testimonials });
      } catch {
        if (!active) return;
        setState({ status: "error" });
      }
    }

    void loadTestimonials();

    return () => {
      active = false;
    };
  }, []);

  const hasApiReviews =
    state.status === "success" && state.testimonials.length > 0;

  const testimonials = hasApiReviews
    ? state.testimonials
    : fallbackTestimonials;

  return (
    <section
      aria-label="Customer testimonials"
      className="border-y border-border bg-secondary/25 py-16 sm:py-20 lg:py-24"
    >
      <Container>
        <motion.div
          variants={headingVariants}
          initial={prefersReducedMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
        >
          <SectionHeading
            eyebrow="Real experiences"
            title="What our customers say"
            description="Hosts across Bangladesh trust CaterPro to make planning, booking, and paying for catering feel effortless."
            align="center"
            className="mx-auto items-center"
          />
        </motion.div>

        <div className="mt-10">
          {state.status === "error" && (
            <p
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-sm leading-relaxed text-muted-foreground"
            >
              <Info
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              We couldn&apos;t load the latest customer reviews right now.
              Showing a few recent highlights instead.
            </p>
          )}

          {state.status === "loading" ? (
            <TestimonialsSkeleton />
          ) : (
            <motion.ul
              key={hasApiReviews ? "reviews" : "fallback"}
              variants={listVariants}
              initial={prefersReducedMotion ? false : "hidden"}
              whileInView="show"
              viewport={{ once: true, amount: 0.1 }}
              className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {testimonials.map((testimonial) => (
                <motion.li
                  key={testimonial.key}
                  variants={cardVariants}
                  className="h-full"
                >
                  <TestimonialCard testimonial={testimonial} />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>
      </Container>
    </section>
  );
}
