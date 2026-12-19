import type { Metadata } from "next";
import { Suspense } from "react";
import { PackagesExplorer } from "@/components/packages/PackagesExplorer";
import { PackagesGridSkeleton } from "@/components/packages/PackagesGridSkeleton";
import { Container } from "@/components/shared/Container";
import { Skeleton } from "@/components/shared/Skeleton";

export const metadata: Metadata = {
  title: "Catering Packages",
  description:
    "Browse and compare catering packages across Bangladesh by category, price per person, and guest count.",
};

function PackagesFallback() {
  return (
    <div aria-label="Loading packages page" aria-busy="true">
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end border-t border-border/70 pt-4">
          <Skeleton className="h-8 w-32 rounded-lg" />
        </div>
      </div>

      <div className="mt-8 flex items-center gap-3">
        <Skeleton className="h-4 w-44" />
      </div>

      <div className="mt-5">
        <PackagesGridSkeleton />
      </div>
    </div>
  );
}

export default function PackagesPage() {
  return (
    <main className="flex-1 bg-background">
      <section className="border-b border-border bg-secondary/25 py-10 sm:py-14">
        <Container>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Catering packages
          </p>
          <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Find the right menu for your event
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Search and compare curated menus from local caterers by category,
            price per person, and minimum guest count.
          </p>
        </Container>
      </section>

      <section className="py-8 sm:py-10 lg:py-12">
        <Container>
          <Suspense fallback={<PackagesFallback />}>
            <PackagesExplorer />
          </Suspense>
        </Container>
      </section>
    </main>
  );
}
