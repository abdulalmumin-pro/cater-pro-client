"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowRight, PackageOpen } from "lucide-react";
import { PackageCard } from "@/components/packages/PackageCard";
import { Container } from "@/components/shared/Container";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

interface FeaturedPackage {
  key: string;
  id: string | null;
  name: string;
  description: string;
  image: string | null;
  pricePerPerson: number | null;
  minGuests: number | null;
  categoryName: string | null;
}

type FeaturedState =
  | { status: "loading" }
  | { status: "success"; packages: FeaturedPackage[] }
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

function getNumber(
  record: Record<string, unknown>,
  keys: string[],
): number | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return null;
}

function extractList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;

  if (!payload || typeof payload !== "object") return [];

  const record = payload as Record<string, unknown>;

  if (Array.isArray(record.data)) return record.data;
  if (Array.isArray(record.packages)) return record.packages;
  if (Array.isArray(record.items)) return record.items;

  if (
    record.data &&
    typeof record.data === "object" &&
    !Array.isArray(record.data)
  ) {
    const data = record.data as Record<string, unknown>;
    if (Array.isArray(data.packages)) return data.packages;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.data)) return data.data;
  }

  return [];
}

function buildCategoryMap(payload: unknown): Map<string, string> {
  const categoryMap = new Map<string, string>();

  for (const item of extractList(payload)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;

    const record = item as Record<string, unknown>;
    const id = getString(record, ["_id", "id"]);
    const name = getString(record, ["name", "title"]);

    if (id && name) {
      categoryMap.set(id, name);
    }
  }

  return categoryMap;
}

function getCategoryName(
  record: Record<string, unknown>,
  categoryMap: Map<string, string>,
): string | null {
  const direct = getString(record, ["categoryName", "categoryLabel"]);
  if (direct) return direct;

  for (const key of ["category", "categoryId"]) {
    const value = record[key];

    if (value && typeof value === "object" && !Array.isArray(value)) {
      const nestedName = getString(value as Record<string, unknown>, [
        "name",
        "title",
      ]);
      if (nestedName) return nestedName;
    } else if (typeof value === "string" && value.trim()) {
      const mapped = categoryMap.get(value.trim());
      if (mapped) return mapped;
    }
  }

  return null;
}

function normalizePackage(
  value: unknown,
  index: number,
  categoryMap: Map<string, string>,
): FeaturedPackage | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const name = getString(record, ["name", "title"]);
  if (!name) return null;

  const id = getString(record, ["_id", "id"]);

  return {
    key: id ?? `${name}-${index}`,
    id,
    name,
    description:
      getString(record, ["description", "shortDescription", "summary"]) ?? "",
    image: getString(record, ["image", "imageUrl", "coverImage"]),
    pricePerPerson: getNumber(record, ["pricePerPerson", "price"]),
    minGuests: getNumber(record, ["minGuests", "minimumGuests"]),
    categoryName: getCategoryName(record, categoryMap),
  };
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return "We couldn't load featured packages. Please try again.";
}

async function fetchFeaturedPackages(): Promise<FeaturedPackage[]> {
  const [packagesResult, categoriesResult] = await Promise.allSettled([
    api.get<unknown>("/packages/featured", {
      token: null,
      cache: "no-store",
    }),
    api.get<unknown>("/categories", {
      token: null,
      cache: "no-store",
    }),
  ]);

  if (packagesResult.status === "rejected") {
    throw packagesResult.reason;
  }

  const categoryMap =
    categoriesResult.status === "fulfilled"
      ? buildCategoryMap(categoriesResult.value)
      : new Map<string, string>();

  return extractList(packagesResult.value)
    .map((item, index) => normalizePackage(item, index, categoryMap))
    .filter((item): item is FeaturedPackage => item !== null)
    .slice(0, 6);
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

function FeaturedPackagesSkeleton() {
  return (
    <ul
      aria-label="Loading featured catering packages"
      aria-busy="true"
      className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <li
          key={index}
          className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
        >
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="flex flex-1 flex-col p-5">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-5/6" />
            <Skeleton className="mt-3 h-4 w-1/3" />
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function FeaturedPackages() {
  const prefersReducedMotion = useReducedMotion();
  const [state, setState] = useState<FeaturedState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadFeaturedPackages() {
      try {
        const packages = await fetchFeaturedPackages();
        if (!active) return;
        setState({ status: "success", packages });
      } catch (error) {
        if (!active) return;
        setState({ status: "error", message: getErrorMessage(error) });
      }
    }

    void loadFeaturedPackages();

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
      aria-label="Featured catering packages"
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
            eyebrow="Handpicked for your event"
            title="Featured catering packages"
            description="Standout menus from local caterers, with clear per-person pricing and minimum guest counts."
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
          {state.status === "loading" && <FeaturedPackagesSkeleton />}

          {state.status === "error" && (
            <ErrorState
              title="Featured packages are taking a moment"
              description={state.message}
              onRetry={handleRetry}
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/packages">Browse all packages</Link>
                </Button>
              }
            />
          )}

          {state.status === "success" && state.packages.length === 0 && (
            <EmptyState
              icon={<PackageOpen className="size-6" aria-hidden="true" />}
              title="No featured packages yet"
              description="Our caterers are preparing new signature menus. Browse all available packages in the meantime."
              action={
                <Button asChild variant="outline">
                  <Link href="/packages">
                    Browse all packages
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              }
            />
          )}

          {state.status === "success" && state.packages.length > 0 && (
            <motion.ul
              variants={gridVariants}
              initial={prefersReducedMotion ? false : "hidden"}
              whileInView="show"
              viewport={{ once: true, amount: 0.1 }}
              className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {state.packages.map((pkg) => (
                <motion.li
                  key={pkg.key}
                  variants={cardVariants}
                  className="h-full"
                >
                  <PackageCard
                    id={pkg.id}
                    name={pkg.name}
                    description={pkg.description}
                    image={pkg.image}
                    pricePerPerson={pkg.pricePerPerson}
                    minGuests={pkg.minGuests}
                    categoryName={pkg.categoryName}
                  />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>
      </Container>
    </section>
  );
}
