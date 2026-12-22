"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Building2,
  CalendarDays,
  Eye,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserX,
} from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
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
import type { AdminManager, AdminManagerDetails } from "@/types/admin";

type ManagersState =
  | { status: "loading" }
  | { status: "success"; managers: AdminManager[] }
  | { status: "error"; message: string };

type StatusFilter = "All" | "Active" | "Inactive";

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-44";

const addManagerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password must be at most 128 characters"),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number must be at most 30 characters")
    .refine(
      (value) => !value || /^[+]?[\d\s().-]{6,24}$/.test(value),
      "Enter a valid phone number",
    ),
  businessName: z
    .string()
    .trim()
    .max(120, "Business name must be at most 120 characters"),
  city: z.string().trim().max(80, "City must be at most 80 characters"),
});

type AddManagerValues = z.infer<typeof addManagerSchema>;

function ManagersSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading managers" aria-busy="true">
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

interface AddManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

function AddManagerDialog({
  open,
  onOpenChange,
  onCreated,
}: AddManagerDialogProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AddManagerValues>({
    resolver: zodResolver(addManagerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      phone: "",
      businessName: "",
      city: "",
    },
    mode: "onTouched",
  });

  async function onSubmit(values: AddManagerValues) {
    try {
      await adminApi.post("/managers", {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        phone: values.phone.trim(),
        businessName: values.businessName.trim(),
        city: values.city.trim(),
      });
      toast.success("Manager added and authorized.", {
        description:
          "The manager can now sign in and start building a package catalog.",
      });
      onCreated();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to create this manager account. Please try again.",
        ),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!isSubmitting} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">
            Add &amp; authorize manager
          </DialogTitle>
          <DialogDescription>
            Create a manager login and activate it immediately. Share the email
            and temporary password with the manager so they can sign in.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          aria-busy={isSubmitting}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="manager-name"
              label="Full name"
              placeholder="e.g. Rafiq Hasan"
              error={errors.name?.message}
              disabled={isSubmitting}
              {...register("name")}
            />
            <FormField
              id="manager-email"
              label="Email"
              type="email"
              placeholder="manager@example.com"
              error={errors.email?.message}
              disabled={isSubmitting}
              {...register("email")}
            />
            <FormField
              id="manager-password"
              label="Temporary password"
              type="password"
              placeholder="At least 6 characters"
              error={errors.password?.message}
              hint="The manager can use this password to sign in."
              disabled={isSubmitting}
              {...register("password")}
            />
            <FormField
              id="manager-phone"
              label="Phone"
              placeholder="+880 1XXX XXXXXX"
              error={errors.phone?.message}
              disabled={isSubmitting}
              {...register("phone")}
            />
            <FormField
              id="manager-business-name"
              label="Business name"
              placeholder="e.g. Dhaka Royal Catering"
              error={errors.businessName?.message}
              disabled={isSubmitting}
              {...register("businessName")}
            />
            <FormField
              id="manager-city"
              label="City"
              placeholder="e.g. Dhaka"
              error={errors.city?.message}
              disabled={isSubmitting}
              {...register("city")}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner size="sm" className="text-current" />}
              {isSubmitting ? "Adding manager..." : "Add manager"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface ManagerDetailsDialogProps {
  managerId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}

function ManagerDetailsDialog({
  managerId,
  open,
  onOpenChange,
  onChanged,
}: ManagerDetailsDialogProps) {
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "success"; details: AdminManagerDetails }
    | { status: "error"; message: string }
  >({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [updating, setUpdating] = useState(false);

  const reload = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!open || !managerId) return;
    let active = true;

    async function loadDetails() {
      setState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminManagerDetails;
        }>(`/managers/${encodeURIComponent(managerId ?? "")}`);
        if (!active) return;
        setState({ status: "success", details: response.data });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load this manager's details. Please try again.",
          ),
        });
      }
    }

    void loadDetails();

    return () => {
      active = false;
    };
  }, [managerId, open, refreshKey]);

  async function handleToggleActive(manager: AdminManager) {
    setUpdating(true);
    try {
      const nextActive = !manager.isActive;
      await adminApi.patch(`/managers/${encodeURIComponent(manager.id)}`, {
        isActive: nextActive,
      });
      toast.success(
        nextActive
          ? "Manager authorized and activated."
          : "Manager deactivated.",
        {
          description: nextActive
            ? `${manager.name} can now access the manager workspace.`
            : `${manager.name} will no longer be able to access the manager workspace.`,
        },
      );
      onChanged();
      reload();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to update this manager's status. Please try again.",
        ),
      );
    } finally {
      setUpdating(false);
    }
  }

  const manager = state.status === "success" ? state.details.manager : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">
            Manager details
          </DialogTitle>
          <DialogDescription>
            {manager
              ? `Profile, catalog, and booking activity for ${manager.businessName || manager.name}.`
              : "Manager profile and activity."}
          </DialogDescription>
        </DialogHeader>

        {state.status === "loading" && (
          <div className="space-y-4 py-2">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        )}

        {state.status === "error" && (
          <ErrorState
            title="We couldn't load manager details"
            description={state.message}
            onRetry={reload}
          />
        )}

        {state.status === "success" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-background/60 p-4">
              <div className="flex min-w-0 items-center gap-3">
                {manager?.image ? (
                  <div
                    role="img"
                    aria-label={`${manager.name} avatar`}
                    className="size-12 shrink-0 rounded-xl border border-border bg-accent/40 bg-cover bg-center"
                    style={{
                      backgroundImage: `url("${manager.image.replace(/"/g, "%22")}")`,
                    }}
                  />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-heading text-base font-semibold text-primary">
                    {getInitials(manager?.name ?? "Manager")}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-heading text-lg font-semibold text-foreground">
                    {manager?.name}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {manager?.businessName || "Business profile not set"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <StatusBadge
                      status={manager?.isActive ? "Active" : "Inactive"}
                      kind="general"
                    />
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      <ShieldCheck className="size-3" aria-hidden="true" />
                      {manager?.accountLinked
                        ? "Login linked"
                        : "Directory profile"}
                    </span>
                  </div>
                </div>
              </div>
              {manager && (
                <Button
                  type="button"
                  variant={manager.isActive ? "outline" : "default"}
                  size="sm"
                  disabled={updating}
                  onClick={() => void handleToggleActive(manager)}
                >
                  {updating ? (
                    <Spinner size="sm" />
                  ) : manager.isActive ? (
                    <UserX aria-hidden="true" />
                  ) : (
                    <UserCheck aria-hidden="true" />
                  )}
                  {manager.isActive ? "Deactivate" : "Authorize manager"}
                </Button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="text-xs text-muted-foreground">Packages</p>
                <p className="mt-1 font-heading text-xl font-semibold text-foreground">
                  {formatNumber(manager?.packageCount ?? 0)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatNumber(manager?.activePackageCount ?? 0)} active
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="text-xs text-muted-foreground">Bookings</p>
                <p className="mt-1 font-heading text-xl font-semibold text-foreground">
                  {formatNumber(manager?.bookingCount ?? 0)}
                </p>
                <p className="text-xs text-muted-foreground">All time</p>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3 sm:col-span-2">
                <p className="text-xs text-muted-foreground">Paid revenue</p>
                <p className="mt-1 font-heading text-xl font-semibold text-foreground">
                  {formatCurrency(manager?.paidRevenue ?? 0)}
                </p>
                <p className="text-xs text-muted-foreground">
                  From paid bookings
                </p>
              </div>
            </div>

            <dl className="grid gap-x-4 gap-y-3 rounded-xl border border-border bg-background/60 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Mail className="size-3.5" aria-hidden="true" />
                  Email
                </dt>
                <dd className="mt-1 break-all font-medium text-foreground">
                  {manager?.email || "Not set"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Phone className="size-3.5" aria-hidden="true" />
                  Phone
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {manager?.phone || "Not set"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Building2 className="size-3.5" aria-hidden="true" />
                  Business
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {manager?.businessName || "Not set"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Location
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {[manager?.area, manager?.city].filter(Boolean).join(", ") ||
                    manager?.address ||
                    "Not set"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-muted-foreground">
                  Business description
                </dt>
                <dd className="mt-1 leading-relaxed text-muted-foreground">
                  {manager?.businessDescription || "No description provided."}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Manager ID
                </dt>
                <dd className="mt-1 font-mono text-xs break-all text-muted-foreground">
                  {manager?.id}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Joined
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {formatDate(manager?.createdAt)}
                </dd>
              </div>
            </dl>

            <section>
              <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
                <Package className="size-4 text-primary" aria-hidden="true" />
                Packages ({state.details.packages.length})
              </h3>
              {state.details.packages.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm text-muted-foreground">
                  This manager has not created any packages yet.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border/70 rounded-xl border border-border bg-background/50">
                  {state.details.packages.slice(0, 6).map((pkg) => (
                    <li
                      key={pkg._id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {pkg.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {pkg.categoryName || "Uncategorized"} ·{" "}
                          {formatCurrency(pkg.pricePerPerson)} per person
                        </p>
                      </div>
                      <StatusBadge
                        status={pkg.isActive ? "Active" : "Inactive"}
                        kind="general"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
                <CalendarDays
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Recent bookings ({state.details.bookings.length})
              </h3>
              {state.details.bookings.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-border bg-background/50 p-4 text-sm text-muted-foreground">
                  No bookings have been placed with this manager yet.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border/70 rounded-xl border border-border bg-background/50">
                  {state.details.bookings.slice(0, 5).map((booking) => (
                    <li
                      key={booking._id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {booking.eventType} ·{" "}
                          {booking.packageSnapshot?.name ??
                            booking.packageName ??
                            "Catering package"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {booking.customerName || "Customer"} ·{" "}
                          {formatDate(booking.eventDate)} ·{" "}
                          {formatCurrency(booking.totalAmount)}
                        </p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdminManagers() {
  const [state, setState] = useState<ManagersState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [addOpen, setAddOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadManagers() {
      setState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminManager[];
        }>("/managers");
        if (!active) return;
        setState({ status: "success", managers: response.data });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load managers. Please try again.",
          ),
        });
      }
    }

    void loadManagers();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const managers = useMemo(
    () => (state.status === "success" ? state.managers : []),
    [state],
  );

  const filteredManagers = useMemo(() => {
    return managers.filter((manager) => {
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" ? manager.isActive : !manager.isActive);
      if (!matchesStatus) return false;
      if (!debouncedSearch) return true;

      const haystack = [
        manager.name,
        manager.email,
        manager.phone ?? "",
        manager.businessName ?? "",
        manager.businessDescription ?? "",
        manager.address ?? "",
        manager.area ?? "",
        manager.city ?? "",
        manager.id,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(debouncedSearch);
    });
  }, [debouncedSearch, managers, statusFilter]);

  const summary = useMemo(() => {
    return {
      total: managers.length,
      active: managers.filter((manager) => manager.isActive).length,
      inactive: managers.filter((manager) => !manager.isActive).length,
      packages: managers.reduce(
        (total, manager) => total + manager.packageCount,
        0,
      ),
    };
  }, [managers]);

  const hasFilters = search.trim() !== "" || statusFilter !== "All";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
  }

  async function handleToggleActive(manager: AdminManager) {
    setActionId(manager.id);
    try {
      const nextActive = !manager.isActive;
      await adminApi.patch(`/managers/${encodeURIComponent(manager.id)}`, {
        isActive: nextActive,
      });
      toast.success(
        nextActive
          ? "Manager authorized and activated."
          : "Manager deactivated.",
        {
          description: nextActive
            ? `${manager.name} can now access the manager workspace.`
            : `${manager.name} will no longer be able to access the manager workspace.`,
        },
      );
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to update this manager's status. Please try again.",
        ),
      );
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Managers"
        description="Add and authorize catering managers, review their business profiles, and manage account access."
        action={
          <Button type="button" size="sm" onClick={() => setAddOpen(true)}>
            <Plus aria-hidden="true" />
            Add manager
          </Button>
        }
      />

      {state.status === "loading" && <ManagersSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load managers"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && (
        <>
          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total managers"
              value={formatNumber(summary.total)}
              description="Manager profiles across the platform."
              icon={UserCog}
            />
            <StatCard
              title="Active managers"
              value={formatNumber(summary.active)}
              description="Authorized to access the manager workspace."
              icon={UserCheck}
              tone="success"
            />
            <StatCard
              title="Inactive managers"
              value={formatNumber(summary.inactive)}
              description="Paused or awaiting authorization."
              icon={UserX}
              tone="warning"
            />
            <StatCard
              title="Manager packages"
              value={formatNumber(summary.packages)}
              description="Packages created across all managers."
              icon={Package}
              tone="primary"
            />
          </div>

          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="admin-managers-search" className="sr-only">
                  Search managers
                </label>
                <input
                  id="admin-managers-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search managers by name, email, business, or city..."
                  className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
                />
              </div>

              <div>
                <label htmlFor="admin-managers-status" className="sr-only">
                  Filter by manager status
                </label>
                <select
                  id="admin-managers-status"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={selectClass}
                >
                  <option value="All">All statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <p className="text-xs text-muted-foreground">
                {filteredManagers.length} of {managers.length} manager
                {managers.length === 1 ? "" : "s"} shown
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

          {managers.length === 0 && (
            <EmptyState
              icon={<UserCog className="size-6" aria-hidden="true" />}
              title="No managers yet"
              description="Add and authorize a catering manager to start building packages on CaterPro."
              action={
                <Button type="button" onClick={() => setAddOpen(true)}>
                  <Plus aria-hidden="true" />
                  Add manager
                </Button>
              }
            />
          )}

          {managers.length > 0 && filteredManagers.length === 0 && (
            <EmptyState
              icon={<Search className="size-6" aria-hidden="true" />}
              title="No managers match your filters"
              description="Try a different search term or status filter."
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

          {filteredManagers.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <div
                role="region"
                aria-label="All catering managers"
                tabIndex={0}
                className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
              >
                <table className="w-full min-w-[960px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                      <th scope="col" className="py-3 pr-4 pl-5 font-semibold">
                        Manager
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Contact
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Location
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-semibold"
                      >
                        Packages
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-semibold"
                      >
                        Bookings
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Status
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
                    {filteredManagers.map((manager) => (
                      <tr
                        key={manager.id}
                        className="align-middle transition-colors hover:bg-background/40"
                      >
                        <td className="py-4 pr-4 pl-5">
                          <div className="flex min-w-0 items-center gap-3">
                            {manager.image ? (
                              <div
                                role="img"
                                aria-label={`${manager.name} avatar`}
                                className="size-11 shrink-0 rounded-xl border border-border bg-accent/40 bg-cover bg-center"
                                style={{
                                  backgroundImage: `url("${manager.image.replace(/"/g, "%22")}")`,
                                }}
                              />
                            ) : (
                              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                                {getInitials(manager.name)}
                              </span>
                            )}
                            <div className="min-w-0 max-w-[240px]">
                              <p className="truncate font-semibold text-foreground">
                                {manager.name}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {manager.businessName ||
                                  "Business profile not set"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="max-w-[210px] truncate text-muted-foreground">
                            {manager.email || "No email"}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {manager.phone || "No phone"}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">
                          {[manager.area, manager.city]
                            .filter(Boolean)
                            .join(", ") ||
                            manager.address ||
                            "—"}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                          {formatNumber(manager.activePackageCount)}
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            / {formatNumber(manager.packageCount)}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                          {formatNumber(manager.bookingCount)}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge
                            status={manager.isActive ? "Active" : "Inactive"}
                            kind="general"
                          />
                        </td>
                        <td className="py-4 pr-5 pl-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setDetailsId(manager.id)}
                            >
                              <Eye aria-hidden="true" />
                              Details
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={actionId === manager.id}
                              onClick={() => void handleToggleActive(manager)}
                              className={
                                manager.isActive
                                  ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  : "text-success hover:bg-success/10 hover:text-success"
                              }
                            >
                              {actionId === manager.id ? (
                                <Spinner size="sm" />
                              ) : manager.isActive ? (
                                <UserX aria-hidden="true" />
                              ) : (
                                <UserCheck aria-hidden="true" />
                              )}
                              {manager.isActive ? "Deactivate" : "Authorize"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {addOpen && (
        <AddManagerDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          onCreated={refresh}
        />
      )}

      <ManagerDetailsDialog
        managerId={detailsId}
        open={Boolean(detailsId)}
        onOpenChange={(open) => {
          if (!open) setDetailsId(null);
        }}
        onChanged={refresh}
      />
    </div>
  );
}
