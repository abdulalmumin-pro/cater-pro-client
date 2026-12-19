"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Package,
  PackageOpen,
  ReceiptText,
  Sparkles,
  Tags,
  UserCog,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  extractApiList,
  extractApiRecord,
  getApiErrorMessage,
  getNumber,
} from "@/lib/data";
import { formatCurrency, formatNumber } from "@/lib/format";
import {
  normalizeCategory,
  normalizePackage,
} from "@/lib/normalizers";
import type { Category, Package as CateringPackage } from "@/types";

type OverviewState =
  | { status: "loading" }
  | {
      status: "success";
      packages: CateringPackage[];
      totalPackages: number;
      categories: Category[];
    }
  | { status: "error"; message: string };

const pendingModules = [
  {
    label: "Bookings",
    description: "Platform-wide booking activity across managers.",
    href: "/dashboard/admin/bookings",
    icon: CalendarCheck,
  },
  {
    label: "Customers",
    description: "Customer directory and account management.",
    href: "/dashboard/admin/customers",
    icon: Users,
  },
  {
    label: "Managers",
    description: "Catering manager directory and approvals.",
    href: "/dashboard/admin/managers",
    icon: UserCog,
  },
  {
    label: "Transactions",
    description: "Platform payment and refund records.",
    href: "/dashboard/admin/transactions",
    icon: ReceiptText,
  },
] as const;

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading overview" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}

export function AdminOverview() {
  const [state, setState] = useState<OverviewState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadOverview() {
      setState({ status: "loading" });
      try {
        const [packagesPayload, categoriesPayload] = await Promise.all([
          api.get<unknown>("/packages", {
            query: { limit: 100, sort: "newest" },
            token: null,
            cache: "no-store",
          }),
          api.get<unknown>("/categories", {
            token: null,
            cache: "no-store",
          }),
        ]);
        if (!active) return;

        const packages = extractApiList(packagesPayload)
          .map((item, index) => normalizePackage(item, index))
          .filter((item): item is CateringPackage => item !== null);

        const categories = extractApiList(categoriesPayload)
          .map((item, index) => normalizeCategory(item, index))
          .filter((item): item is Category => item !== null);

        const record = extractApiRecord(packagesPayload);
        const totalPackages = record
          ? (getNumber(record, ["total"]) ?? packages.length)
          : packages.length;

        setState({
          status: "success",
          packages,
          totalPackages,
          categories,
        });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load the platform overview. Please try again.",
          ),
        });
      }
    }

    void loadOverview();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const derived = useMemo(() => {
    if (state.status !== "success") {
      return {
        categoryNames: new Map<string, string>(),
        packageCounts: new Map<string, number>(),
        featuredCount: 0,
        menuItemCount: 0,
        recentPackages: [] as CateringPackage[],
      };
    }

    const categoryNames = new Map(
      state.categories.map((category) => [category._id, category.name]),
    );
    const packageCounts = new Map<string, number>();
    let featuredCount = 0;
    let menuItemCount = 0;

    for (const pkg of state.packages) {
      packageCounts.set(
        pkg.categoryId,
        (packageCounts.get(pkg.categoryId) ?? 0) + 1,
      );
      if (pkg.isFeatured) featuredCount += 1;
      menuItemCount += pkg.menuItems.length;
    }

    const recentPackages = [...state.packages]
      .sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
      })
      .slice(0, 5);

    return {
      categoryNames,
      packageCounts,
      featuredCount,
      menuItemCount,
      recentPackages,
    };
  }, [state]);

  const header = (
    <DashboardPageHeader
      role="admin"
      title="Overview"
      description="Keep an eye on the public catalog, categories, and which admin tools are connected."
      action={
        <Button asChild size="sm">
          <Link href="/dashboard/admin/packages">
            Review packages
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      }
    />
  );

  if (state.status === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <OverviewSkeleton />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title="We couldn't load the platform overview"
          description={state.message}
          onRetry={refresh}
        />
      </div>
    );
  }

  const {
    categoryNames,
    packageCounts,
    featuredCount,
    menuItemCount,
    recentPackages,
  } = derived;

  return (
    <div className="space-y-6">
      {header}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active packages"
          value={formatNumber(state.totalPackages)}
          description={
            state.totalPackages > state.packages.length
              ? `Public catalog total. The newest ${formatNumber(state.packages.length)} are loaded in this workspace.`
              : "Active packages in the public catalog."
          }
          icon={Package}
          href="/dashboard/admin/packages"
        />
        <StatCard
          title="Categories"
          value={formatNumber(state.categories.length)}
          description="Groups customers use to browse packages."
          icon={Tags}
          tone="primary"
          href="/dashboard/admin/categories"
        />
        <StatCard
          title="Featured packages"
          value={formatNumber(featuredCount)}
          description="Highlighted on the public home page."
          icon={Sparkles}
          tone="warning"
        />
        <StatCard
          title="Menu items"
          value={formatNumber(menuItemCount)}
          description="Dishes included across the loaded packages."
          icon={UtensilsCrossed}
          tone="success"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Recently added packages
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The newest active listings across the platform.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/admin/packages">View catalog</Link>
            </Button>
          </div>

          {recentPackages.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-background/60 p-5 text-sm text-muted-foreground">
              No active packages have been published yet. Once managers
              activate packages, they will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border/70">
              {recentPackages.map((pkg) => (
                <li
                  key={pkg._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">
                      {pkg.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {categoryNames.get(pkg.categoryId) ?? "Uncategorized"}{" "}
                      &middot; {formatCurrency(pkg.pricePerPerson)} per person
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {pkg.isFeatured && (
                      <StatusBadge status="Featured" kind="general" />
                    )}
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={`/packages/${encodeURIComponent(pkg._id)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View
                        <ArrowUpRight aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Categories overview
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Package counts from the active catalog.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/admin/categories">Manage</Link>
            </Button>
          </div>

          {state.categories.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border bg-background/60 p-5">
              <p className="text-sm text-muted-foreground">
                No categories have been created yet.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-3">
                <Link href="/dashboard/admin/categories">
                  Create a category
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {state.categories.slice(0, 6).map((category) => (
                <li
                  key={category._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {category.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      /{category.slug}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {formatNumber(packageCounts.get(category._id) ?? 0)} package
                    {(packageCounts.get(category._id) ?? 0) === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Workspace modules
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Categories and the public package catalog are connected. The
              modules below still need admin endpoints on the server.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            Categories &amp; packages live
          </span>
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {pendingModules.map(({ label, description, href, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full flex-col rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/25 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    API pending
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-foreground">
                  {label}
                </h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">
                  {description}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  Open module
                  <ArrowUpRight
                    className="size-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {state.packages.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <PackageOpen className="size-4 text-primary" aria-hidden="true" />
            No packages are visible in the public catalog right now.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/packages">Open public catalog</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
