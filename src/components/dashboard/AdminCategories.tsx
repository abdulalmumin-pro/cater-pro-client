"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Tags,
  Trash2,
} from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import {
  extractApiList,
  getApiErrorMessage,
} from "@/lib/data";
import { normalizeCategory, normalizePackage } from "@/lib/normalizers";
import { cn } from "@/lib/utils";
import type { Category, Package as CateringPackage } from "@/types";

type CategoryListState =
  | { status: "loading" }
  | {
      status: "success";
      categories: Category[];
      packageCounts: Map<string, number>;
    }
  | { status: "error"; message: string };

const textareaFieldClass =
  "w-full resize-y rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60";

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(100, "Slug must be at most 100 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers, and single hyphens only",
    ),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be at most 1000 characters"),
  image: z
    .string()
    .trim()
    .max(500, "Image URL must be at most 500 characters"),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function CategoriesSkeleton() {
  return (
    <div
      className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      aria-label="Loading categories"
      aria-busy="true"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-64 w-full rounded-2xl" />
      ))}
    </div>
  );
}

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  onSaved: () => void;
}

function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  onSaved,
}: CategoryFormDialogProps) {
  const isEdit = Boolean(category);
  const [slugLocked, setSlugLocked] = useState(isEdit);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      description: category?.description ?? "",
      image: category?.image ?? "",
    },
    mode: "onTouched",
  });

  async function onSubmit(values: CategoryFormValues) {
    const payload = {
      name: values.name.trim(),
      slug: values.slug.trim(),
      description: values.description.trim(),
      image: values.image.trim(),
    };

    try {
      if (category) {
        await api.put<unknown>(
          `/categories/${encodeURIComponent(category._id)}`,
          payload,
        );
        toast.success("Category updated.", {
          description: `${payload.name} is now up to date.`,
        });
      } else {
        await api.post<unknown>("/categories", payload);
        toast.success("Category created.", {
          description: `${payload.name} is ready for managers to use.`,
        });
      }

      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          isEdit
            ? "Unable to update this category. Please try again."
            : "Unable to create this category. Please try again.",
        ),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!isSubmitting} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">
            {isEdit ? "Edit category" : "New category"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update how this category appears to customers browsing packages."
              : "Create a category so managers can group their catering packages."}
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
              id="category-name"
              label="Name"
              placeholder="e.g. Wedding Catering"
              error={errors.name?.message}
              disabled={isSubmitting}
              {...register("name", {
                onChange: (event) => {
                  if (!slugLocked) {
                    setValue("slug", slugify(event.target.value), {
                      shouldValidate: false,
                    });
                  }
                },
              })}
            />

            <FormField
              id="category-slug"
              label="Slug"
              placeholder="e.g. wedding-catering"
              error={errors.slug?.message}
              hint={
                isEdit
                  ? "Used in catalog filters. Change only if you need to."
                  : "Lowercase letters, numbers, and hyphens."
              }
              disabled={isSubmitting}
              {...register("slug", {
                onChange: () => setSlugLocked(true),
              })}
            />
          </div>

          <FormField
            id="category-image"
            label="Image URL"
            placeholder="https://..."
            error={errors.image?.message}
            hint="Optional. Use a public image URL."
            disabled={isSubmitting}
            {...register("image")}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="category-description"
              className="block text-sm font-medium text-foreground"
            >
              Description
            </label>
            <textarea
              id="category-description"
              rows={3}
              placeholder="Describe the events or occasions this category suits..."
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={
                errors.description ? "category-description-error" : undefined
              }
              disabled={isSubmitting}
              className={cn(
                textareaFieldClass,
                errors.description &&
                  "border-destructive focus:border-destructive focus:ring-destructive/20",
              )}
              {...register("description")}
            />
            {errors.description && (
              <p
                id="category-description-error"
                role="alert"
                className="text-sm font-medium text-destructive"
              >
                {errors.description.message}
              </p>
            )}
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
              {isSubmitting
                ? isEdit
                  ? "Saving changes..."
                  : "Creating category..."
                : isEdit
                  ? "Save changes"
                  : "Create category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminCategories() {
  const [state, setState] = useState<CategoryListState>({
    status: "loading",
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      setState({ status: "loading" });

      try {
        const [categoriesPayload, packagesPayload] = await Promise.all([
          api.get<unknown>("/categories", { cache: "no-store" }),
          api
            .get<unknown>("/packages", {
              query: { limit: 100 },
              token: null,
              cache: "no-store",
            })
            .catch(() => null),
        ]);
        if (!active) return;

        const categories = extractApiList(categoriesPayload)
          .map((item, index) => normalizeCategory(item, index))
          .filter((item): item is Category => item !== null);

        const packages = packagesPayload
          ? extractApiList(packagesPayload)
              .map((item, index) => normalizePackage(item, index))
              .filter((item): item is CateringPackage => item !== null)
          : [];

        const packageCounts = new Map<string, number>();
        for (const pkg of packages) {
          packageCounts.set(
            pkg.categoryId,
            (packageCounts.get(pkg.categoryId) ?? 0) + 1,
          );
        }

        setState({ status: "success", categories, packageCounts });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load categories. Please try again.",
          ),
        });
      }
    }

    void loadCategories();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const filteredCategories = useMemo(() => {
    if (state.status !== "success") return [];
    if (!debouncedSearch) return state.categories;

    return state.categories.filter((category) =>
      [category.name, category.slug, category.description]
        .join(" ")
        .toLowerCase()
        .includes(debouncedSearch),
    );
  }, [debouncedSearch, state]);

  function openCreateDialog() {
    setEditingCategory(null);
    setFormOpen(true);
  }

  function openEditDialog(category: Category) {
    setEditingCategory(category);
    setFormOpen(true);
  }

  async function handleDeleteCategory() {
    if (!deleteTarget) return;

    try {
      await api.delete<unknown>(
        `/categories/${encodeURIComponent(deleteTarget._id)}`,
      );
      toast.success("Category deleted.", {
        description: `${deleteTarget.name} is no longer listed in the catalog.`,
      });
      setDeleteTarget(null);
      refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to delete this category. It may still be used by a package.",
        ),
      );
      setDeleteTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Categories"
        description="Create and organize the categories customers use to browse catering packages."
        action={
          <Button type="button" size="sm" onClick={openCreateDialog}>
            <Plus aria-hidden="true" />
            New category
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
            <label htmlFor="admin-categories-search" className="sr-only">
              Search categories
            </label>
            <input
              id="admin-categories-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories by name or slug..."
              className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
            />
          </div>

          <div className="flex items-center gap-2">
            <p className="text-xs text-muted-foreground">
              {state.status === "success"
                ? `${filteredCategories.length} of ${state.categories.length} categor${state.categories.length === 1 ? "y" : "ies"}`
                : "Loading categories..."}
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

      {state.status === "loading" && <CategoriesSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load categories"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && state.categories.length === 0 && (
        <EmptyState
          icon={<Tags className="size-6" aria-hidden="true" />}
          title="No categories yet"
          description="Create your first category so managers can group catering packages and customers can browse by occasion."
          action={
            <Button type="button" onClick={openCreateDialog}>
              <Plus aria-hidden="true" />
              Create category
            </Button>
          }
        />
      )}

      {state.status === "success" &&
        state.categories.length > 0 &&
        filteredCategories.length === 0 && (
          <EmptyState
            icon={<Search className="size-6" aria-hidden="true" />}
            title="No categories match your search"
            description="Try a different category name or slug."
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

      {state.status === "success" && filteredCategories.length > 0 && (
        <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCategories.map((category) => {
            const packageCount = state.packageCounts.get(category._id) ?? 0;

            return (
              <li key={category._id} className="h-full">
                <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                  <div className="relative aspect-[16/7] w-full overflow-hidden border-b border-border bg-accent/40">
                    {category.image ? (
                      <div
                        role="img"
                        aria-label={`${category.name} category`}
                        className="size-full bg-cover bg-center"
                        style={{
                          backgroundImage: `url("${category.image.replace(/"/g, "%22")}")`,
                        }}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex size-full items-center justify-center bg-accent/60"
                      >
                        <span className="flex size-12 items-center justify-center rounded-2xl bg-card text-primary shadow-card">
                          <ImageIcon className="size-6" />
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                        {category.name}
                      </h2>
                      <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                        /{category.slug}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {category.description ||
                        "No description has been added for this category yet."}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
                      <span className="text-xs text-muted-foreground">
                        {packageCount} active package
                        {packageCount === 1 ? "" : "s"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(category)}
                        >
                          <Pencil aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${category.name}`}
                          onClick={() => setDeleteTarget(category)}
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

      {formOpen && (
        <CategoryFormDialog
          key={editingCategory?._id ?? "new"}
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setEditingCategory(null);
          }}
          category={editingCategory}
          onSaved={refresh}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this category?"
        description={
          deleteTarget
            ? `This will remove ${deleteTarget.name} from the catalog. Categories that are still assigned to any package cannot be deleted.`
            : ""
        }
        confirmLabel="Delete category"
        cancelLabel="Keep category"
        confirmVariant="destructive"
        onConfirm={handleDeleteCategory}
      />
    </div>
  );
}
