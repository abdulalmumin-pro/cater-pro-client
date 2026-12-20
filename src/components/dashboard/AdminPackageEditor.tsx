"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, SquarePen } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import {
  PackageForm,
  type PackageFormInitialValues,
  type PackageFormPayload,
} from "@/components/packages/PackageForm";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/data";
import { normalizeCategory } from "@/lib/normalizers";
import { FOOD_CATEGORIES, type Category } from "@/types";
import type { AdminPackage } from "@/types/admin";

interface AdminPackageEditorProps {
  packageId: string;
}

export function AdminPackageEditor({ packageId }: AdminPackageEditorProps) {
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "success"; pkg: AdminPackage }
    | { status: "error"; message: string; notFound: boolean }
  >({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadPackage() {
      setState({ status: "loading" });
      try {
        const response = await adminApi.get<{
          success: boolean;
          data: AdminPackage;
        }>(`/packages/${encodeURIComponent(packageId)}`);
        if (!active) return;
        setState({ status: "success", pkg: response.data });
      } catch (error) {
        if (!active) return;
        const notFound =
          (error instanceof ApiError && error.status === 404) ||
          (error instanceof Error &&
            error.message.toLowerCase().includes("not found"));

        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load this package. Please try again.",
          ),
          notFound,
        });
      }
    }

    void loadPackage();

    return () => {
      active = false;
    };
  }, [packageId, refreshKey]);

  const loadCategories = useCallback(async (): Promise<Category[]> => {
    const response = await adminApi.get<{
      success: boolean;
      categories?: unknown[];
    }>("/packages");
    return (response.categories ?? [])
      .map((item, index) => normalizeCategory(item, index))
      .filter((item): item is Category => item !== null);
  }, []);

  const handleSubmit = useCallback(
    async (payload: PackageFormPayload): Promise<string | void> => {
      const response = await adminApi.patch<{
        success: boolean;
        data?: AdminPackage | null;
      }>(`/packages/${encodeURIComponent(packageId)}`, payload);
      return response.data?.name;
    },
    [packageId],
  );

  const initialValues = useMemo<PackageFormInitialValues | undefined>(() => {
    if (state.status !== "success") return undefined;
    const { pkg } = state;

    return {
      name: pkg.name,
      description: pkg.description,
      categoryId: pkg.categoryId,
      image: pkg.image ?? "",
      pricePerPerson: pkg.pricePerPerson,
      minGuests: pkg.minGuests,
      additionalInfo: pkg.additionalInfo ?? "",
      isActive: pkg.isActive,
      isFeatured: pkg.isFeatured,
      menuItems: pkg.menuItems.map((item) => ({
        name: item.name,
        description: item.description,
        foodCategory: FOOD_CATEGORIES.includes(
          item.foodCategory as (typeof FOOD_CATEGORIES)[number],
        )
          ? item.foodCategory
          : "Other",
        image: item.image ?? "",
      })),
    };
  }, [state]);

  const backButton = (
    <Button asChild variant="outline" size="sm">
      <Link href="/dashboard/admin/packages">
        <ArrowLeft aria-hidden="true" />
        Back to packages
      </Link>
    </Button>
  );

  const header = (
    <DashboardPageHeader
      role="admin"
      title="Edit Package"
      description="Update this package's details, pricing, menu, and catalog visibility on behalf of its manager."
      action={backButton}
    />
  );

  if (state.status === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <Skeleton className="h-[34rem] w-full rounded-2xl" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title={
            state.notFound
              ? "Package not found"
              : "We couldn't load this package"
          }
          description={
            state.notFound
              ? "This package may have been deleted or is no longer available."
              : state.message
          }
          onRetry={state.notFound ? undefined : refresh}
          action={backButton}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
        <SquarePen className="size-3.5 text-primary" aria-hidden="true" />
        Editing {state.pkg.name}
        {state.pkg.managerName ? ` · ${state.pkg.managerName}` : ""}
      </div>
      <PackageForm
        key={state.pkg._id}
        mode="edit"
        packageId={state.pkg._id}
        initialValues={initialValues}
        loadCategories={loadCategories}
        onSubmit={handleSubmit}
        cancelHref="/dashboard/admin/packages"
        successRedirect="/dashboard/admin/packages"
      />
    </div>
  );
}
