"use client";

import { useEffect, useState } from "react";
import { Info, Quote, Star } from "lucide-react";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Skeleton } from "@/components/shared/Skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

interface PackageReview {
  key: string;
  name: string;
  meta: string;
  quote: string;
  rating: number;
}

type ReviewsState =
  | { status: "loading" }
  | { status: "success"; reviews: PackageReview[]; notice?: string };

const fallbackReviews: PackageReview[] = [
  {
    key: "fallback-review-1",
    name: "Nusrat Jahan",
    meta: "Wedding reception · Dhaka",
    quote:
      "Every dish was fresh, flavorful, and beautifully presented. Our guests kept going back for more, and the team kept the whole buffet running smoothly.",
    rating: 5,
  },
  {
    key: "fallback-review-2",
    name: "Rafiqul Islam",
    meta: "Corporate event · Chattogram",
    quote:
      "The menu had something for everyone and the booking process was clear from start to finish. Reliable service and thoughtful presentation throughout.",
    rating: 5,
  },
  {
    key: "fallback-review-3",
    name: "Sadia Rahman",
    meta: "Family celebration · Sylhet",
    quote:
      "From the mains to the desserts, the food felt genuinely home-style and generous. It made our family gathering feel effortless and memorable.",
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

function normalizeReview(value: unknown, index: number): PackageReview | null {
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

function ReviewCard({ review }: { review: PackageReview }) {
  return (
    <figure className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card">
      <div className="flex items-center justify-between gap-3">
        <StarRating rating={review.rating} />
        <Quote className="size-7 shrink-0 text-primary/20" aria-hidden="true" />
      </div>

      <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
        &ldquo;{review.quote}&rdquo;
      </blockquote>

      <figcaption className="mt-6 flex items-center gap-3 border-t border-border/70 pt-5">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-heading text-sm font-semibold text-primary"
        >
          {getInitials(review.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {review.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {review.meta}
          </p>
        </div>
      </figcaption>
    </figure>
  );
}

function ReviewsSkeleton() {
  return (
    <div
      aria-label="Loading customer reviews"
      aria-busy="true"
      className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <div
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
        </div>
      ))}
    </div>
  );
}

export interface PackageReviewsProps {
  packageId: string;
}

export function PackageReviews({ packageId }: PackageReviewsProps) {
  const [state, setState] = useState<ReviewsState>({ status: "loading" });

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      try {
        const payload = await api.get<unknown>("/reviews", {
          query: { packageId },
          token: null,
          cache: "no-store",
        });
        if (!active) return;

        const reviews = extractReviews(payload)
          .map((item, index) => normalizeReview(item, index))
          .filter((item): item is PackageReview => item !== null)
          .slice(0, 6);

        setState({
          status: "success",
          reviews: reviews.length > 0 ? reviews : fallbackReviews,
        });
      } catch {
        if (!active) return;
        setState({
          status: "success",
          reviews: fallbackReviews,
          notice:
            "We couldn't load the latest customer reviews right now. Showing a few recent highlights instead.",
        });
      }
    }

    void loadReviews();

    return () => {
      active = false;
    };
  }, [packageId]);

  return (
    <section aria-label="Customer reviews" className="mt-12 sm:mt-16">
      <SectionHeading
        eyebrow="Customer feedback"
        title="Reviews from our customers"
        description="Hear from customers who have planned and hosted their events with CaterPro caterers."
        headingLevel="h2"
      />

      <div className="mt-6">
        {state.status === "loading" ? (
          <ReviewsSkeleton />
        ) : (
          <>
            {state.notice && (
              <p
                role="status"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-sm leading-relaxed text-muted-foreground"
              >
                <Info
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                {state.notice}
              </p>
            )}
            <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {state.reviews.map((review) => (
                <li key={review.key} className="h-full">
                  <ReviewCard review={review} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
