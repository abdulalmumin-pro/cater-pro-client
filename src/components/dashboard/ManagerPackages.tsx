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
import { extractApiList, getApiErrorMessage } from "@/lib/data";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { normalizeCategory, normalizePackage } from "@/lib/normalizers";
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
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
      aria-label="Loading packages"
      aria-busy="true"
    >
      <div className="border-b border-border px-4 py-3 sm:px-5">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 px-4 py-4 sm:px-5"
          >
            <Skeleton className="size-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2 max-w-56" />
              <Skeleton className="h-3 w-2/3 max-w-72" />
            </div>
            <Skeleton className="hidden h-8 w-24 rounded-lg sm:block" />
            <Skeleton className="h-8 w-20 rounded-lg" />
          </div>
        ))}
      </div>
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
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
          <div
            role="region"
            aria-label="Your packages"
            tabIndex={0}
            className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
          >
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  <th scope="col" className="py-3 pr-4 pl-5 font-semibold">
                    Package
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Category
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Price / person
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Min guests
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Menu
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Updated
                  </th>
                  <th
                    scope="col"
                    className="py-3 pr-5 pl-4 text-right font-semibold"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredPackages.map((pkg) => {
                  const categoryName =
                    state.categoryNames.get(pkg.categoryId) ?? "Uncategorized";
                  const menuCount = pkg.menuItems.length;

                  return (
                    <tr
                      key={pkg._id}
                      className="align-middle transition-colors hover:bg-background/40"
                    >
                      <td className="py-4 pr-4 pl-5">
                        <div className="flex min-w-0 items-center gap-3">
                          {pkg.image ? (
                            <div
                              role="img"
                              aria-label={`${pkg.name} package`}
                              className="size-12 shrink-0 rounded-lg border border-border bg-accent/40 bg-cover bg-center"
                              style={{
                                backgroundImage: `url("${pkg.image.replace(/"/g, "%22")}")`,
                              }}
                            />
                          ) : (
                            <span className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border bg-accent/40 text-primary">
                              <UtensilsCrossed
                                className="size-5"
                                aria-hidden="true"
                              />
                            </span>
                          )}
                          <div className="min-w-0 max-w-[260px]">
                            <p className="truncate font-semibold text-foreground">
                              {pkg.name}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                              {pkg.description ||
                                "No description has been added yet."}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">
                        {categoryName}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                        {formatCurrency(pkg.pricePerPerson)}
                      </td>
                      <td className="px-4 py-4 text-right text-muted-foreground">
                        {formatNumber(pkg.minGuests)}
                      </td>
                      <td className="px-4 py-4 text-right text-muted-foreground">
                        {formatNumber(menuCount)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge
                            status={pkg.isActive ? "Active" : "Inactive"}
                            kind="general"
                          />
                          {pkg.isFeatured && (
                            <StatusBadge status="Featured" kind="general" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-muted-foreground">
                        {formatDate(pkg.updatedAt ?? pkg.createdAt)}
                      </td>
                      <td className="py-4 pr-5 pl-4">
                        <div className="flex items-center justify-end gap-1.5">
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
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
