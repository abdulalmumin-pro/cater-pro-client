"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowRight, ArrowUpRight, UtensilsCrossed } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

interface Category {
  key: string;
  name: string;
  description: string;
  image: string | null;
  href: string;
  packageCount: number | null;
}

type CategoryState =
  | { status: "loading" }
  | { status: "success"; categories: Category[] }
  | { status: "error"; message: string };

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

function normalizeCategory(value: unknown, index: number): Category | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const name = getString(record, ["name", "title"]);
  if (!name) return null;

  const id = getString(record, ["_id", "id"]);
  const slug = getString(record, ["slug"]);
  const queryValue = slug ?? id;
  const rawCount = record.packageCount ?? record.packagesCount;
  const packageCount =
    typeof rawCount === "number" && Number.isFinite(rawCount)
      ? rawCount
      : null;

  return {
    key: id ?? `${name}-${index}`,
    name,
    description:
      getString(record, ["description", "shortDescription"]) ?? "",
    image: getString(record, ["image", "imageUrl", "coverImage"]),
    href: queryValue
      ? `/packages?category=${encodeURIComponent(queryValue)}`
      : "/packages",
    packageCount,
  };
}

function extractCategories(payload: unknown): Category[] {
  let list: unknown = payload;

  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>;

    if (Array.isArray(record.data)) {
      list = record.data;
    } else if (Array.isArray(record.categories)) {
      list = record.categories;
    } else if (Array.isArray(record.items)) {
      list = record.items;
    } else if (
      record.data &&
      typeof record.data === "object" &&
      !Array.isArray(record.data)
    ) {
      const data = record.data as Record<string, unknown>;
      if (Array.isArray(data.categories)) {
        list = data.categories;
      } else if (Array.isArray(data.items)) {
        list = data.items;
      }
    }
  }

  if (!Array.isArray(list)) return [];

  return list
    .map((item, index) => normalizeCategory(item, index))
    .filter((item): item is Category => item !== null);
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return "We couldn't load catering categories. Please try again.";
}

const headingVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const gridVariants: Variants = {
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

const fallbackTones = [
  "bg-accent/60",
  "bg-secondary/70",
  "bg-primary/10",
];

function CategoryArtwork({
  category,
  index,
}: {
  category: Category;
  index: number;
}) {
  if (category.image) {
    return (
      <div
        role="img"
        aria-label={`${category.name} catering`}
        className="h-44 w-full bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.03]"
        style={{
          backgroundImage: `url("${category.image.replace(/"/g, "%22")}")`,
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-44 w-full items-center justify-center",
        fallbackTones[index % fallbackTones.length],
      )}
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-card text-primary shadow-card">
        <UtensilsCrossed className="size-7" />
      </span>
    </div>
  );
}

function CategorySkeletonGrid() {
  return (
    <ul
      aria-label="Loading catering categories"
      aria-busy="true"
      className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <li
          key={index}
          className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
        >
          <Skeleton className="h-44 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Categories() {
  const prefersReducedMotion = useReducedMotion();
  const [state, setState] = useState<CategoryState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const payload = await api.get<unknown>("/categories", {
          token: null,
          cache: "no-store",
        });
        if (!active) return;
        setState({
          status: "success",
          categories: extractCategories(payload),
        });
      } catch (error) {
        if (!active) return;
        setState({ status: "error", message: getErrorMessage(error) });
      }
    }

    void loadCategories();

    return () => {
      active = false;
    };
  }, [attempt]);

  function handleRetry() {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }

  return (
    <section
      aria-label="Popular catering categories"
      className="bg-background py-16 sm:py-20 lg:py-24"
    >
      <Container>
        <motion.div
          variants={headingVariants}
          initial={prefersReducedMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
        >
          <SectionHeading
            eyebrow="Browse by craving"
            title="Popular catering categories"
            description="Find the right catering style for your event, from traditional feasts to modern party menus."
            action={
              <Button asChild variant="outline">
                <Link href="/packages">
                  View all packages
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            }
          />
        </motion.div>

        <div className="mt-10">
          {state.status === "loading" && <CategorySkeletonGrid />}

          {state.status === "error" && (
            <ErrorState
              title="Categories are taking a moment"
              description={state.message}
              onRetry={handleRetry}
            />
          )}

          {state.status === "success" && state.categories.length === 0 && (
            <EmptyState
              icon={<UtensilsCrossed className="size-6" aria-hidden="true" />}
              title="No catering categories yet"
              description="New menus are being prepared. Check back soon or browse all available packages."
              action={
                <Button asChild variant="outline">
                  <Link href="/packages">Browse packages</Link>
                </Button>
              }
            />
          )}

          {state.status === "success" && state.categories.length > 0 && (
            <motion.ul
              variants={gridVariants}
              initial={prefersReducedMotion ? false : "hidden"}
              whileInView="show"
              viewport={{ once: true, amount: 0.1 }}
              className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-4"
            >
              {state.categories.map((category, index) => (
                <motion.li
                  key={category.key}
                  variants={cardVariants}
                  className="h-full"
                >
                  <Link
                    href={category.href}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <div className="relative overflow-hidden border-b border-border bg-accent/40">
                      <CategoryArtwork category={category} index={index} />
                      {category.packageCount !== null && (
                        <span className="absolute right-3 top-3 rounded-full bg-card/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-xs backdrop-blur-sm">
                          {category.packageCount}{" "}
                          {category.packageCount === 1
                            ? "package"
                            : "packages"}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                        {category.name}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {category.description ||
                          "Explore curated menus and packages for this category."}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-primary">
                        View packages
                        <ArrowUpRight
                          className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>
      </Container>
    </section>
  );
}
