"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  PackagePlus,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import {
  extractApiList,
  getApiErrorMessage,
} from "@/lib/data";
import { formatCurrency, formatNumber } from "@/lib/format";
import {
  normalizeCategory,
  normalizePackage,
} from "@/lib/normalizers";
import type { Category, Package as CateringPackage } from "@/types";

type PackageListState =
  | { status: "loading" }
  | {
      status: "success";
      packages: CateringPackage[];
      categoryNames: Map<string, string>;
    }
  | { status: "error"; message: string };

function PackagesSkeleton() {
  return (
    <div
      className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      aria-label="Loading packages"
      aria-busy="true"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-80 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function ManagerPackages() {
  const [state, setState] = useState<PackageListState>({
    status: "loading",
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CateringPackage | null>(
    null,
  );
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadPackages() {
      setState({ status: "loading" });
      try {
        const [packagesPayload, categoriesPayload] = await Promise.all([
          api.get<unknown>("/packages/mine", { cache: "no-store" }),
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

        const categoryNames = new Map(
          categories.map((category) => [category._id, category.name]),
        );

        setState({ status: "success", packages, categoryNames });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load your packages. Please try again.",
          ),
        });
      }
    }

    void loadPackages();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const filteredPackages = useMemo(() => {
    if (state.status !== "success") return [];

    if (!debouncedSearch) return state.packages;

    return state.packages.filter((pkg) => {
      const categoryName = state.categoryNames.get(pkg.categoryId) ?? "";
      const haystack = [
        pkg.name,
        pkg.description,
        categoryName,
        pkg.isActive ? "active" : "inactive",
        pkg.isFeatured ? "featured" : "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(debouncedSearch);
    });
  }, [debouncedSearch, state]);

  async function handleDeletePackage() {
    if (!deleteTarget) return;

    try {
      const response = await api.delete<unknown>(
        `/packages/${encodeURIComponent(deleteTarget._id)}`,
      );
      const message =
        response &&
        typeof response === "object" &&
        typeof (response as Record<string, unknown>).message === "string"
          ? ((response as Record<string, unknown>).message as string)
          : "Package deleted successfully.";
      toast.success(message);
      setDeleteTarget(null);
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to delete this package. Please try again.",
        ),
      );
      setDeleteTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="manager"
        title="My Packages"
        description="Create, organize, and update the catering packages customers see on CaterPro."
        action={
          <Button asChild size="sm">
            <Link href="/dashboard/manager/packages/new">
              <PackagePlus aria-hidden="true" />
              New package
            </Link>
          </Button>
        }
      />

      <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <label htmlFor="manager-packages-search" className="sr-only">
              Search packages
            </label>
            <input
              id="manager-packages-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search packages by name or category..."
              className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
            />
          </div>

          <div className="flex items-center gap-2">
            <p className="text-xs text-muted-foreground">
              {state.status === "success"
                ? `${filteredPackages.length} of ${state.packages.length} package${state.packages.length === 1 ? "" : "s"}`
                : "Loading packages..."}
            </p>
            {search && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearch("")}
              >
                <RotateCcw aria-hidden="true" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </section>

      {state.status === "loading" && <PackagesSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load your packages"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && state.packages.length === 0 && (
        <EmptyState
          icon={<UtensilsCrossed className="size-6" aria-hidden="true" />}
          title="No packages yet"
          description="Create your first catering package with pricing, minimum guests, and a menu so customers can start booking."
          action={
            <Button asChild>
              <Link href="/dashboard/manager/packages/new">
                <PackagePlus aria-hidden="true" />
                Create package
              </Link>
            </Button>
          }
        />
      )}

      {state.status === "success" &&
        state.packages.length > 0 &&
        filteredPackages.length === 0 && (
          <EmptyState
            icon={<Search className="size-6" aria-hidden="true" />}
            title="No packages match your search"
            description="Try a different package name, category, or status keyword."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearch("")}
              >
                Clear search
              </Button>
            }
          />
        )}

      {state.status === "success" && filteredPackages.length > 0 && (
        <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredPackages.map((pkg) => {
            const categoryName =
              state.categoryNames.get(pkg.categoryId) ?? "Uncategorized";

            return (
              <li key={pkg._id} className="h-full">
                <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-accent/40">
                    {pkg.image ? (
                      <div
                        role="img"
                        aria-label={`${pkg.name} package`}
                        className="size-full bg-cover bg-center"
                        style={{
                          backgroundImage: `url("${pkg.image.replace(/"/g, "%22")}")`,
                        }}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex size-full items-center justify-center bg-accent/60"
                      >
                        <span className="flex size-12 items-center justify-center rounded-2xl bg-card text-primary shadow-card">
                          <UtensilsCrossed className="size-6" />
                        </span>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-card/95 px-2.5 py-0.5 text-xs font-semibold text-primary shadow-xs backdrop-blur-sm">
                        {categoryName}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                        {pkg.name}
                      </h2>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge
                          status={pkg.isActive ? "Active" : "Inactive"}
                          kind="general"
                        />
                        {pkg.isFeatured && (
                          <StatusBadge status="Featured" kind="general" />
                        )}
                      </div>
                    </div>

                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {pkg.description ||
                        "No description has been added for this package yet."}
                    </p>

                    <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                      <div className="rounded-lg bg-background/60 p-2.5">
                        <dt className="text-xs text-muted-foreground">
                          Per person
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {formatCurrency(pkg.pricePerPerson)}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-background/60 p-2.5">
                        <dt className="text-xs text-muted-foreground">
                          Min guests
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {formatNumber(pkg.minGuests)}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
                      <span className="text-xs text-muted-foreground">
                        {pkg.menuItems.length} menu item
                        {pkg.menuItems.length === 1 ? "" : "s"}
                      </span>
                      <div className="flex gap-1.5">
                        <Button asChild variant="outline" size="sm">
                          <Link
                            href={`/dashboard/manager/packages/${encodeURIComponent(pkg._id)}/edit`}
                          >
                            <Pencil aria-hidden="true" />
                            Edit
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${pkg.name}`}
                          onClick={() => setDeleteTarget(pkg)}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this package?"
        description={
          deleteTarget
            ? `This will remove ${deleteTarget.name} from your packages. Packages with existing bookings are deactivated instead of permanently deleted.`
            : ""
        }
        confirmLabel="Delete package"
        cancelLabel="Keep package"
        confirmVariant="destructive"
        onConfirm={handleDeletePackage}
      />
    </div>
  );
}
