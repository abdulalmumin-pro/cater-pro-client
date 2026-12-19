"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, PackagePlus, SquarePen } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import {
  PackageForm,
  type PackageFormInitialValues,
} from "@/components/packages/PackageForm";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api";
import { extractApiRecord, getApiErrorMessage } from "@/lib/data";
import { normalizePackageDetail } from "@/lib/normalizers";
import { FOOD_CATEGORIES } from "@/types";
import type { PackageDetail } from "@/types";

interface ManagerPackageEditorProps {
  packageId?: string;
}

export function ManagerPackageEditor({ packageId }: ManagerPackageEditorProps) {
  const isEdit = Boolean(packageId);
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "success"; pkg: PackageDetail }
    | { status: "error"; message: string; notFound: boolean }
  >({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!packageId) return;
    let active = true;

    async function loadPackage() {
      setState({ status: "loading" });
      try {
        const payload = await api.get<unknown>(
          `/packages/mine/${encodeURIComponent(packageId ?? "")}`,
          { cache: "no-store" },
        );
        if (!active) return;

        const record = extractApiRecord(payload);
        const pkg = record ? normalizePackageDetail(record) : null;

        if (!pkg) {
          setState({
            status: "error",
            message: "We couldn't find this package.",
            notFound: true,
          });
          return;
        }

        setState({ status: "success", pkg });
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

  const initialValues = useMemo<PackageFormInitialValues | undefined>(() => {
    if (!packageId || state.status !== "success") return undefined;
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
  }, [packageId, state]);

  const backButton = (
    <Button asChild variant="outline" size="sm">
      <Link href="/dashboard/manager/packages">
        <ArrowLeft aria-hidden="true" />
        Back to packages
      </Link>
    </Button>
  );

  const header = (
    <DashboardPageHeader
      role="manager"
      title={isEdit ? "Edit Package" : "Create Package"}
      description={
        isEdit
          ? "Update this package's details, pricing, menu, and availability."
          : "Build a new catering package with pricing, menu items, and event details."
      }
      action={backButton}
    />
  );

  if (!isEdit) {
    return (
      <div className="space-y-6">
        {header}
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
          <PackagePlus className="size-3.5 text-primary" aria-hidden="true" />
          New package draft
        </div>
        <PackageForm mode="create" />
      </div>
    );
  }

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
            state.notFound ? "Package not found" : "We couldn't load this package"
          }
          description={
            state.notFound
              ? "This package may have been removed or does not belong to your account."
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
      </div>
      <PackageForm
        key={state.pkg._id}
        mode="edit"
        packageId={state.pkg._id}
        initialValues={initialValues}
      />
    </div>
  );
}
