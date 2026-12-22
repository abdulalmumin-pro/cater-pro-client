"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/useDebounce";
import { adminApi } from "@/lib/admin-api";
import { useSession } from "@/lib/auth-client";
import { getApiErrorMessage } from "@/lib/data";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { Role } from "@/types";
import type { AdminCustomer } from "@/types/admin";

type CustomersState =
  | { status: "loading" }
  | { status: "success"; customers: AdminCustomer[] }
  | { status: "error"; message: string };

type RoleFilter = "All" | Role;

const ROLES: Role[] = ["customer", "manager", "admin"];

const roleLabels: Record<Role, string> = {
  customer: "Customer",
  manager: "Manager",
  admin: "Admin",
};

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 sm:w-44";

const roleSelectClass =
  "h-9 w-full min-w-[8.5rem] rounded-lg border border-input bg-background px-2.5 text-sm font-medium text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60";

function CustomersSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading customers" aria-busy="true">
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
  if (parts.length === 0) return "U";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function AdminCustomers() {
  const { data: session } = useSession();
  const [state, setState] = useState<CustomersState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("All");
  const [pendingChange, setPendingChange] = useState<{
    customer: AdminCustomer;
    role: Role;
  } | null>(null);
  const [updating, setUpdating] = useState(false);
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCustomers() {
      setState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminCustomer[];
        }>("/customers");
        if (!active) return;
        setState({ status: "success", customers: response.data });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load customers. Please try again.",
          ),
        });
      }
    }

    void loadCustomers();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const customers = useMemo(
    () => (state.status === "success" ? state.customers : []),
    [state],
  );

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      if (roleFilter !== "All" && customer.role !== roleFilter) return false;
      if (!debouncedSearch) return true;

      const haystack = [
        customer.name,
        customer.email,
        customer.phone ?? "",
        customer.id,
        customer.role,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(debouncedSearch);
    });
  }, [customers, debouncedSearch, roleFilter]);

  const summary = useMemo(
    () => ({
      total: customers.length,
      customers: customers.filter((item) => item.role === "customer").length,
      managers: customers.filter((item) => item.role === "manager").length,
      admins: customers.filter((item) => item.role === "admin").length,
    }),
    [customers],
  );

  const hasFilters = search.trim() !== "" || roleFilter !== "All";

  function clearFilters() {
    setSearch("");
    setRoleFilter("All");
  }

  async function handleConfirmRoleChange() {
    if (!pendingChange) return;
    const { customer, role } = pendingChange;

    setUpdating(true);
    try {
      await adminApi.patch(`/customers/${encodeURIComponent(customer.id)}`, {
        role,
      });
      toast.success(`Role updated to ${roleLabels[role].toLowerCase()}.`, {
        description:
          role === "manager"
            ? `${customer.name} can now access the manager workspace with a manager profile.`
            : role === "admin"
              ? `${customer.name} now has full administrator access.`
              : `${customer.name} now has customer access.`,
      });
      setPendingChange(null);
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to update this account's role. Please try again.",
        ),
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Customers"
        description="Search registered accounts, review booking activity, and update access roles with confirmation."
      />

      {state.status === "loading" && <CustomersSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load customers"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && (
        <>
          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total accounts"
              value={formatNumber(summary.total)}
              description="Registered users across every role."
              icon={Users}
            />
            <StatCard
              title="Customers"
              value={formatNumber(summary.customers)}
              description="Accounts that can book catering packages."
              icon={ShieldCheck}
              tone="success"
            />
            <StatCard
              title="Managers"
              value={formatNumber(summary.managers)}
              description="Accounts with access to the manager workspace."
              icon={UserCog}
              tone="primary"
            />
            <StatCard
              title="Admins"
              value={formatNumber(summary.admins)}
              description="Accounts with full platform administration access."
              icon={Wallet}
              tone="warning"
            />
          </div>

          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="admin-customers-search" className="sr-only">
                  Search accounts
                </label>
                <input
                  id="admin-customers-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search accounts by name, email, phone, or ID..."
                  className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
                />
              </div>

              <div>
                <label htmlFor="admin-customers-role" className="sr-only">
                  Filter by role
                </label>
                <select
                  id="admin-customers-role"
                  value={roleFilter}
                  onChange={(event) =>
                    setRoleFilter(event.target.value as RoleFilter)
                  }
                  className={selectClass}
                >
                  <option value="All">All roles</option>
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {roleLabels[role]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <p className="text-xs text-muted-foreground">
                {filteredCustomers.length} of {customers.length} account
                {customers.length === 1 ? "" : "s"} shown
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

          {customers.length === 0 && (
            <EmptyState
              icon={<Users className="size-6" aria-hidden="true" />}
              title="No accounts yet"
              description="Registered customers, managers, and admins will appear here."
            />
          )}

          {customers.length > 0 && filteredCustomers.length === 0 && (
            <EmptyState
              icon={<Search className="size-6" aria-hidden="true" />}
              title="No accounts match your filters"
              description="Try a different search term or role filter."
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

          {filteredCustomers.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <div
                role="region"
                aria-label="All customer accounts"
                tabIndex={0}
                className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
              >
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                      <th scope="col" className="py-3 pr-4 pl-5 font-semibold">
                        Account
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Contact
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-semibold"
                      >
                        Bookings
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-semibold"
                      >
                        Paid total
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Joined
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Role
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredCustomers.map((customer) => {
                      const isSelf = session?.user?.id === customer.id;

                      return (
                        <tr
                          key={customer.id}
                          className="align-middle transition-colors hover:bg-background/40"
                        >
                          <td className="py-4 pr-4 pl-5">
                            <div className="flex min-w-0 items-center gap-3">
                              {customer.image ? (
                                <div
                                  role="img"
                                  aria-label={`${customer.name} avatar`}
                                  className="size-11 shrink-0 rounded-xl border border-border bg-accent/40 bg-cover bg-center"
                                  style={{
                                    backgroundImage: `url("${customer.image.replace(/"/g, "%22")}")`,
                                  }}
                                />
                              ) : (
                                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                                  {getInitials(customer.name)}
                                </span>
                              )}
                              <div className="min-w-0 max-w-[240px]">
                                <p className="flex items-center gap-1.5 truncate font-semibold text-foreground">
                                  {customer.name}
                                  {isSelf && (
                                    <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                                      You
                                    </span>
                                  )}
                                </p>
                                <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                                  {customer.id}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <p className="max-w-[230px] truncate text-muted-foreground">
                              {customer.email || "No email"}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {customer.phone || "No phone"}
                            </p>
                          </td>
                          <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                            {formatNumber(customer.bookingCount)}
                          </td>
                          <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-foreground">
                            {formatCurrency(customer.paidTotal)}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays
                                className="size-3.5 text-primary"
                                aria-hidden="true"
                              />
                              {formatDate(customer.createdAt)}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <label
                              htmlFor={`customer-role-${customer.id}`}
                              className="sr-only"
                            >
                              Change role for {customer.name}
                            </label>
                            <select
                              id={`customer-role-${customer.id}`}
                              value={customer.role}
                              disabled={isSelf || updating}
                              title={
                                isSelf
                                  ? "You cannot change your own admin role."
                                  : `Change role for ${customer.name}`
                              }
                              onChange={(event) => {
                                const nextRole = event.target.value as Role;
                                if (nextRole === customer.role) return;
                                setPendingChange({ customer, role: nextRole });
                              }}
                              className={roleSelectClass}
                            >
                              {ROLES.map((role) => (
                                <option key={role} value={role}>
                                  {roleLabels[role]}
                                </option>
                              ))}
                            </select>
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

      <ConfirmDialog
        open={Boolean(pendingChange)}
        onOpenChange={(open) => {
          if (!open && !updating) setPendingChange(null);
        }}
        title="Change this account's role?"
        description={
          pendingChange
            ? `Change ${pendingChange.customer.name} from ${roleLabels[pendingChange.customer.role]} to ${roleLabels[pendingChange.role]}? ${
                pendingChange.role === "manager"
                  ? "A manager profile will be created or activated so they can access the manager workspace."
                  : pendingChange.customer.role === "manager"
                    ? "Their manager profile will be deactivated and manager workspace access will be removed."
                    : pendingChange.role === "admin"
                      ? "They will receive full administrator access to all platform data and settings."
                      : "They will have standard customer access."
              }`
            : ""
        }
        confirmLabel="Update role"
        cancelLabel="Keep current role"
        onConfirm={handleConfirmRoleChange}
        isLoading={updating}
      />
    </div>
  );
}
