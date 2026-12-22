"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  Package,
  Pencil,
  RotateCcw,
  Search,
  Star,
  Tags,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Spinner } from "@/components/shared/Spinner";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDebounce } from "@/hooks/useDebounce";
import { adminApi } from "@/lib/admin-api";
import { getApiErrorMessage } from "@/lib/data";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";
import type { AdminPackage } from "@/types/admin";

type PackagesState =
  | { status: "loading" }
  | { status: "success"; packages: AdminPackage[]; categories: Category[] }
  | { status: "error"; message: string };

type VisibilityFilter = "All" | "Active" | "Hidden";

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25";

function PackagesSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading packages" aria-busy="true">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

interface VisibilityToggleProps {
  packageName: string;
  isActive: boolean;
  busy: boolean;
  onToggle: () => void;
}

function VisibilityToggle({
  packageName,
  isActive,
  busy,
  onToggle,
}: VisibilityToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isActive}
      aria-label={`${isActive ? "Hide" : "Publish"} ${packageName}`}
      title={isActive ? "Visible to customers — click to hide" : "Hidden from customers — click to publish"}
      disabled={busy}
      onClick={onToggle}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60",
        isActive
          ? "border-success/25 bg-success/10 text-success hover:bg-success/15"
          : "border-border bg-muted text-muted-foreground hover:bg-muted/80",
      )}
    >
      <span
        className={cn(
          "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors",
          isActive ? "bg-success" : "bg-muted-foreground/40",
        )}
        aria-hidden="true"
      >
        <span
          className={cn(
            "inline-block size-3 rounded-full bg-white shadow-xs transition-transform",
            isActive ? "translate-x-3.5" : "translate-x-0.5",
          )}
        />
      </span>
      {busy ? (
        <Spinner size="sm" className="text-current" />
      ) : isActive ? (
        <Eye className="size-3.5" aria-hidden="true" />
      ) : (
        <EyeOff className="size-3.5" aria-hidden="true" />
      )}
      {isActive ? "Visible" : "Hidden"}
    </button>
  );
}

export function AdminPackages() {
  const [state, setState] = useState<PackagesState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("All");
  const [toggleId, setToggleId] = useState<string | null>(null);
  const [viewTarget, setViewTarget] = useState<AdminPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPackage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadPackages() {
      setState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminPackage[];
          categories: Category[];
        }>("/packages");
        if (!active) return;
        setState({
          status: "success",
          packages: response.data,
          categories: response.categories ?? [],
        });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load packages. Please try again.",
          ),
        });
      }
    }

    void loadPackages();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const packages = useMemo(
    () => (state.status === "success" ? state.packages : []),
    [state],
  );

  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      if (categoryFilter !== "All" && pkg.categoryId !== categoryFilter) {
        return false;
      }
      if (visibilityFilter === "Active" && !pkg.isActive) return false;
      if (visibilityFilter === "Hidden" && pkg.isActive) return false;
      if (!debouncedSearch) return true;

      const haystack = [
        pkg.name,
        pkg.description,
        pkg.managerName ?? "",
        pkg.manager?.businessName ?? "",
        pkg.manager?.name ?? "",
        pkg.categoryName ?? pkg.category?.name ?? "",
        pkg._id,
        pkg.isActive ? "active visible" : "inactive hidden",
        pkg.isFeatured ? "featured" : "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(debouncedSearch);
    });
  }, [categoryFilter, debouncedSearch, packages, visibilityFilter]);

  const summary = useMemo(
    () => ({
      total: packages.length,
      active: packages.filter((pkg) => pkg.isActive).length,
      hidden: packages.filter((pkg) => !pkg.isActive).length,
      featured: packages.filter((pkg) => pkg.isFeatured).length,
    }),
    [packages],
  );

  const hasFilters =
    search.trim() !== "" ||
    categoryFilter !== "All" ||
    visibilityFilter !== "All";

  function clearFilters() {
    setSearch("");
    setCategoryFilter("All");
    setVisibilityFilter("All");
  }

  async function handleToggleVisibility(pkg: AdminPackage) {
    setToggleId(pkg._id);
    try {
      const nextActive = !pkg.isActive;
      await adminApi.patch(`/packages/${encodeURIComponent(pkg._id)}`, {
        isActive: nextActive,
      });
      setState((current) => {
        if (current.status !== "success") return current;
        return {
          ...current,
          packages: current.packages.map((item) =>
            item._id === pkg._id ? { ...item, isActive: nextActive } : item,
          ),
        };
      });
      setViewTarget((current) =>
        current && current._id === pkg._id
          ? { ...current, isActive: nextActive }
          : current,
      );
      toast.success(
        nextActive ? "Package published." : "Package hidden from customers.",
        {
          description: nextActive
            ? `${pkg.name} is now visible in the public catalog.`
            : `${pkg.name} is now hidden from the public catalog.`,
        },
      );
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to update package visibility. Please try again.",
        ),
      );
    } finally {
      setToggleId(null);
    }
  }

  async function handleDeletePackage() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await adminApi.delete<{
        success: boolean;
        message?: string;
      }>(`/packages/${encodeURIComponent(deleteTarget._id)}`);
      toast.success(response.message ?? "Package deleted successfully.");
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
    } finally {
      setDeleting(false);
    }
  }

  const categories = state.status === "success" ? state.categories : [];

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Packages"
        description="Search, review, edit, and moderate every catering package listed across the platform."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/packages" target="_blank" rel="noreferrer">
              Open public catalog
            </Link>
          </Button>
        }
      />

      {state.status === "loading" && <PackagesSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load packages"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && (
        <>
          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total packages"
              value={formatNumber(summary.total)}
              description="Packages across every manager."
              icon={Package}
            />
            <StatCard
              title="Visible packages"
              value={formatNumber(summary.active)}
              description="Currently shown in the public catalog."
              icon={Eye}
              tone="success"
            />
            <StatCard
              title="Hidden packages"
              value={formatNumber(summary.hidden)}
              description="Unpublished packages hidden from customers."
              icon={EyeOff}
              tone="warning"
            />
            <StatCard
              title="Featured packages"
              value={formatNumber(summary.featured)}
              description={`${formatNumber(categories.length)} categor${categories.length === 1 ? "y" : "ies"} available for grouping.`}
              icon={Star}
              tone="primary"
            />
          </div>

          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_repeat(2,minmax(0,12rem))]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="admin-packages-search" className="sr-only">
                  Search packages
                </label>
                <input
                  id="admin-packages-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search packages by name, manager, category, or description..."
                  className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
                />
              </div>

              <div>
                <label htmlFor="admin-packages-category" className="sr-only">
                  Filter by category
                </label>
                <select
                  id="admin-packages-category"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className={selectClass}
                >
                  <option value="All">All categories</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="admin-packages-visibility" className="sr-only">
                  Filter by visibility
                </label>
                <select
                  id="admin-packages-visibility"
                  value={visibilityFilter}
                  onChange={(event) =>
                    setVisibilityFilter(event.target.value as VisibilityFilter)
                  }
                  className={selectClass}
                >
                  <option value="All">All visibility</option>
                  <option value="Active">Visible</option>
                  <option value="Hidden">Hidden</option>
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <p className="text-xs text-muted-foreground">
                {filteredPackages.length} of {packages.length} package
                {packages.length === 1 ? "" : "s"} shown
              </p>
              {hasFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                >
                  <RotateCcw aria-hidden="true" />
                  Clear filters
                </Button>
              )}
            </div>
          </section>

          {packages.length === 0 && (
            <EmptyState
              icon={<UtensilsCrossed className="size-6" aria-hidden="true" />}
              title="No packages yet"
              description="Packages created by managers will appear here for review and moderation."
            />
          )}

          {packages.length > 0 && filteredPackages.length === 0 && (
            <EmptyState
              icon={<Search className="size-6" aria-hidden="true" />}
              title="No packages match your filters"
              description="Try a different search term, category, or visibility filter."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearFilters}
                >
                  Clear filters
                </Button>
              }
            />
          )}

          {filteredPackages.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <div
                role="region"
                aria-label="All catering packages"
                tabIndex={0}
                className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
              >
                <table className="w-full min-w-[1080px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                      <th scope="col" className="py-3 pr-4 pl-5 font-semibold">
                        Package
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Manager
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
                        Bookings
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Visibility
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
                        pkg.categoryName ??
                        pkg.category?.name ??
                        "Uncategorized";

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
                                <p className="flex items-center gap-1.5 truncate font-semibold text-foreground">
                                  <span className="truncate">{pkg.name}</span>
                                  {pkg.isFeatured && (
                                    <Star
                                      className="size-3.5 shrink-0 fill-warning text-warning"
                                      aria-label="Featured"
                                    />
                                  )}
                                </p>
                                <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                  {pkg.description ||
                                    "No description has been added yet."}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <p className="max-w-[180px] truncate text-muted-foreground">
                              {pkg.managerName ??
                                pkg.manager?.businessName ??
                                pkg.manager?.name ??
                                "Unassigned"}
                            </p>
                          </td>
                          <td className="px-4 py-4 text-muted-foreground">
                            {categoryName}
                          </td>
                          <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                            {formatCurrency(pkg.pricePerPerson)}
                          </td>
                          <td className="px-4 py-4 text-right whitespace-nowrap text-muted-foreground">
                            {formatNumber(pkg.bookingCount)}
                          </td>
                          <td className="px-4 py-4">
                            <VisibilityToggle
                              packageName={pkg.name}
                              isActive={pkg.isActive}
                              busy={toggleId === pkg._id}
                              onToggle={() => void handleToggleVisibility(pkg)}
                            />
                          </td>
                          <td className="py-4 pr-5 pl-4">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                aria-label={`View ${pkg.name}`}
                                onClick={() => setViewTarget(pkg)}
                              >
                                <Eye aria-hidden="true" />
                                View
                              </Button>
                              <Button asChild variant="outline" size="sm">
                                <Link
                                  href={`/dashboard/admin/packages/${encodeURIComponent(pkg._id)}/edit`}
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
        </>
      )}

      <Dialog
        open={Boolean(viewTarget)}
        onOpenChange={(open) => {
          if (!open) setViewTarget(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              Package details
            </DialogTitle>
            <DialogDescription>
              {viewTarget
                ? `Full catalog record for ${viewTarget.name}.`
                : "Full catalog record."}
            </DialogDescription>
          </DialogHeader>

          {viewTarget && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start gap-4 rounded-xl border border-border bg-background/60 p-4">
                {viewTarget.image ? (
                  <div
                    role="img"
                    aria-label={`${viewTarget.name} cover`}
                    className="h-24 w-36 shrink-0 rounded-lg border border-border bg-accent/40 bg-cover bg-center"
                    style={{
                      backgroundImage: `url("${viewTarget.image.replace(/"/g, "%22")}")`,
                    }}
                  />
                ) : (
                  <span className="flex h-24 w-36 shrink-0 items-center justify-center rounded-lg border border-border bg-accent/40 text-primary">
                    <UtensilsCrossed className="size-7" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-heading text-xl font-semibold text-foreground">
                      {viewTarget.name}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge
                        status={viewTarget.isActive ? "Active" : "Inactive"}
                        kind="general"
                      />
                      {viewTarget.isFeatured && (
                        <StatusBadge status="Featured" kind="general" />
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {viewTarget.managerName ??
                      viewTarget.manager?.businessName ??
                      viewTarget.manager?.name ??
                      "Unassigned manager"}
                    {" · "}
                    {viewTarget.categoryName ??
                      viewTarget.category?.name ??
                      "Uncategorized"}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {viewTarget.description || "No description provided."}
                  </p>
                </div>
              </div>

              <dl className="grid gap-x-4 gap-y-3 rounded-xl border border-border bg-background/60 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Price per person
                  </dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    {formatCurrency(viewTarget.pricePerPerson)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Minimum guests
                  </dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    {formatNumber(viewTarget.minGuests)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Bookings
                  </dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    {formatNumber(viewTarget.bookingCount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Package ID
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs break-all text-muted-foreground">
                    {viewTarget._id}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Created
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {formatDate(viewTarget.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Last updated
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {formatDate(viewTarget.updatedAt)}
                  </dd>
                </div>
                {viewTarget.additionalInfo && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-muted-foreground">
                      Additional information
                    </dt>
                    <dd className="mt-1 leading-relaxed text-muted-foreground">
                      {viewTarget.additionalInfo}
                    </dd>
                  </div>
                )}
              </dl>

              <section>
                <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
                  <Tags className="size-4 text-primary" aria-hidden="true" />
                  Menu items ({viewTarget.menuItems.length})
                </h3>
                {viewTarget.menuItems.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm text-muted-foreground">
                    No menu items have been added to this package.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-border/70 rounded-xl border border-border bg-background/50">
                    {viewTarget.menuItems.map((item, index) => (
                      <li
                        key={item._id ?? `${item.name}-${index}`}
                        className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-2.5 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            {item.name}
                          </p>
                          {item.description && (
                            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                              {item.description}
                            </p>
                          )}
                        </div>
                        <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                          {String(item.foodCategory)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          <DialogFooter>
            {viewTarget && (
              <Button asChild variant="outline">
                <Link
                  href={`/dashboard/admin/packages/${encodeURIComponent(viewTarget._id)}/edit`}
                >
                  <Pencil aria-hidden="true" />
                  Edit package
                </Link>
              </Button>
            )}
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Close
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Delete this package?"
        description={
          deleteTarget
            ? `This will remove ${deleteTarget.name} from the platform. Packages with existing bookings are hidden from the catalog instead of being permanently deleted.`
            : ""
        }
        confirmLabel="Delete package"
        cancelLabel="Keep package"
        confirmVariant="destructive"
        onConfirm={handleDeletePackage}
        isLoading={deleting}
      />
    </div>
  );
}
