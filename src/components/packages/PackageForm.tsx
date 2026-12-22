"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Save, Trash2 } from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { ImageUploadField } from "@/components/packages/ImageUploadField";
import { PackagePreviewPanel } from "@/components/packages/PackagePreviewCard";
import { ErrorState } from "@/components/shared/ErrorState";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  extractApiList,
  extractApiRecord,
  getApiErrorMessage,
} from "@/lib/data";
import { normalizeCategory, normalizePackage } from "@/lib/normalizers";
import { cn } from "@/lib/utils";
import { FOOD_CATEGORIES, type Category } from "@/types";

const selectFieldClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm text-foreground shadow-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60";

const textareaFieldClass =
  "w-full resize-y rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60";

const packageFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Package name is required")
    .max(150, "Package name must be at most 150 characters"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be at most 2000 characters"),
  categoryId: z.string().trim().min(1, "Category is required"),
  image: z
    .string()
    .trim()
    .max(500, "Image URL must be at most 500 characters"),
  pricePerPerson: z
    .string()
    .trim()
    .min(1, "Price per person is required")
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      "Price per person must be greater than 0",
    ),
  minGuests: z
    .string()
    .trim()
    .min(1, "Minimum guests is required")
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) >= 1,
      "Minimum guests must be a whole number of at least 1",
    ),
  additionalInfo: z
    .string()
    .trim()
    .max(2000, "Additional info must be at most 2000 characters"),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  menuItems: z
    .array(
      z.object({
        name: z
          .string()
          .trim()
          .min(1, "Menu item name is required")
          .max(150, "Menu item name must be at most 150 characters"),
        description: z
          .string()
          .trim()
          .max(1000, "Description must be at most 1000 characters"),
        foodCategory: z.enum(FOOD_CATEGORIES),
        image: z
          .string()
          .trim()
          .max(500, "Image URL must be at most 500 characters"),
      }),
    )
    .max(100, "A package can include at most 100 menu items"),
});

type PackageFormValues = z.infer<typeof packageFormSchema>;
type MenuItemFormValues = PackageFormValues["menuItems"][number];

export interface PackageFormInitialValues {
  name: string;
  description?: string;
  categoryId: string;
  image?: string;
  pricePerPerson: number;
  minGuests: number;
  additionalInfo?: string;
  isActive?: boolean;
  isFeatured?: boolean;
  menuItems?: Array<{
    name: string;
    description?: string;
    foodCategory: string;
    image?: string;
  }>;
}

export interface PackageFormPayload {
  name: string;
  description: string;
  categoryId: string;
  image?: string;
  pricePerPerson: number;
  minGuests: number;
  additionalInfo: string;
  isActive: boolean;
  isFeatured: boolean;
  menuItems: Array<{
    name: string;
    description: string;
    foodCategory: (typeof FOOD_CATEGORIES)[number];
    image?: string;
  }>;
}

interface PackageFormProps {
  mode: "create" | "edit";
  packageId?: string;
  initialValues?: PackageFormInitialValues;
  loadCategories?: () => Promise<Category[]>;
  onSubmit?: (payload: PackageFormPayload) => Promise<string | void>;
  onCancel?: () => void;
  cancelHref?: string;
  successRedirect?: string;
}

function toFormValues(
  initialValues?: PackageFormInitialValues,
): PackageFormValues {
  return {
    name: initialValues?.name ?? "",
    description: initialValues?.description ?? "",
    categoryId: initialValues?.categoryId ?? "",
    image: initialValues?.image ?? "",
    pricePerPerson:
      initialValues?.pricePerPerson !== undefined
        ? String(initialValues.pricePerPerson)
        : "",
    minGuests:
      initialValues?.minGuests !== undefined
        ? String(initialValues.minGuests)
        : "1",
    additionalInfo: initialValues?.additionalInfo ?? "",
    isActive: initialValues?.isActive ?? true,
    isFeatured: initialValues?.isFeatured ?? false,
    menuItems: (initialValues?.menuItems ?? []).map((item) => ({
      name: item.name,
      description: item.description ?? "",
      foodCategory: FOOD_CATEGORIES.includes(
        item.foodCategory as (typeof FOOD_CATEGORIES)[number],
      )
        ? (item.foodCategory as (typeof FOOD_CATEGORIES)[number])
        : "Other",
      image: item.image ?? "",
    })),
  };
}

export function PackageForm({
  mode,
  packageId,
  initialValues,
  loadCategories,
  onSubmit: customSubmit,
  onCancel,
  cancelHref = "/dashboard/manager/packages",
  successRedirect = "/dashboard/manager/packages",
}: PackageFormProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoriesAttempt, setCategoriesAttempt] = useState(0);

  const defaultValues = useMemo(
    () => toFormValues(initialValues),
    [initialValues],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PackageFormValues>({
    resolver: zodResolver(packageFormSchema),
    defaultValues,
    mode: "onTouched",
  });

  const {
    fields: menuFields,
    append: appendMenuItem,
    remove: removeMenuItem,
  } = useFieldArray({
    control,
    name: "menuItems",
  });

  const watchedValues = useWatch({
    control,
    defaultValue: defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  useEffect(() => {
    let active = true;

    async function fetchCategories() {
      setCategoriesLoading(true);
      setCategoriesError(null);

      try {
        let list: Category[];

        if (loadCategories) {
          list = await loadCategories();
        } else {
          const payload = await api.get<unknown>("/categories", {
            cache: "no-store",
          });

          list = extractApiList(payload)
            .map((item, index) => normalizeCategory(item, index))
            .filter((item): item is Category => item !== null);
        }
        if (!active) return;

        setCategories(list);
      } catch (error) {
        if (!active) return;
        setCategoriesError(
          getApiErrorMessage(
            error,
            "We couldn't load categories. Please try again.",
          ),
        );
      } finally {
        if (active) setCategoriesLoading(false);
      }
    }

    void fetchCategories();

    return () => {
      active = false;
    };
  }, [categoriesAttempt, loadCategories]);

  function addMenuItem() {
    const item: MenuItemFormValues = {
      name: "",
      description: "",
      foodCategory: "Main Course",
      image: "",
    };
    appendMenuItem(item);
  }

  async function onSubmit(values: PackageFormValues) {
    const payload = {
      name: values.name.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      ...(values.image.trim() ? { image: values.image.trim() } : {}),
      pricePerPerson: Number(values.pricePerPerson),
      minGuests: Number(values.minGuests),
      additionalInfo: values.additionalInfo.trim(),
      isActive: values.isActive,
      isFeatured: values.isFeatured,
      menuItems: values.menuItems.map((item) => ({
        name: item.name.trim(),
        description: item.description.trim(),
        foodCategory: item.foodCategory,
        ...(item.image.trim() ? { image: item.image.trim() } : {}),
      })),
    };

    try {
      let savedName: string | undefined;

      if (customSubmit) {
        const result = await customSubmit(payload);
        savedName = typeof result === "string" ? result : undefined;
      } else {
        const response =
          mode === "create"
            ? await api.post<unknown>("/packages", payload)
            : await api.put<unknown>(
                `/packages/${encodeURIComponent(packageId ?? "")}`,
                payload,
              );

        const record = extractApiRecord(response);
        const savedPackage = record ? normalizePackage(record) : null;
        savedName = savedPackage?.name;
      }

      toast.success(
        mode === "create"
          ? "Package created successfully."
          : "Package updated successfully.",
        {
          description: savedName
            ? `${savedName} is ready for customers.`
            : undefined,
        },
      );

      router.push(successRedirect);
      router.refresh();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          mode === "create"
            ? "Unable to create the package. Please try again."
            : "Unable to update the package. Please try again.",
        ),
      );
    }
  }

  const categorySelectValue = categories.some(
    (category) => category._id === defaultValues.categoryId,
  )
    ? undefined
    : defaultValues.categoryId;

  if (categoriesLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-48 items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground shadow-xs"
      >
        <Spinner size="sm" />
        Loading categories...
      </div>
    );
  }

  if (categoriesError) {
    return (
      <ErrorState
        title="We couldn't load categories"
        description={categoriesError}
        onRetry={() => setCategoriesAttempt((current) => current + 1)}
      />
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isSubmitting}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="mb-5">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Package details
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Give customers a clear picture of the menu and the occasion it
                suits.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FormField
                  id="package-name"
                  label="Package name"
                  placeholder="e.g. Royal Wedding Feast"
                  error={errors.name?.message}
                  disabled={isSubmitting}
                  {...register("name")}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="package-category"
                  className="block text-sm font-medium text-foreground"
                >
                  Category
                </label>
                <select
                  id="package-category"
                  aria-invalid={errors.categoryId ? true : undefined}
                  aria-describedby={
                    errors.categoryId ? "package-category-error" : undefined
                  }
                  disabled={isSubmitting}
                  className={cn(
                    selectFieldClass,
                    errors.categoryId &&
                      "border-destructive focus:border-destructive focus:ring-destructive/20",
                  )}
                  {...register("categoryId")}
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                  {categorySelectValue && (
                    <option value={categorySelectValue}>
                      {categorySelectValue}
                    </option>
                  )}
                </select>
                {errors.categoryId && (
                  <p
                    id="package-category-error"
                    role="alert"
                    className="text-sm font-medium text-destructive"
                  >
                    {errors.categoryId.message}
                  </p>
                )}
              </div>

              <Controller
                control={control}
                name="image"
                render={({ field }) => (
                  <ImageUploadField
                    id="package-image"
                    label="Cover image"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    error={errors.image?.message}
                    hint="Optional. Upload an image or paste a public image URL."
                    disabled={isSubmitting}
                  />
                )}
              />

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="package-description"
                  className="block text-sm font-medium text-foreground"
                >
                  Description
                </label>
                <textarea
                  id="package-description"
                  rows={4}
                  placeholder="Describe the experience, servings, and occasion..."
                  aria-invalid={errors.description ? true : undefined}
                  aria-describedby={
                    errors.description ? "package-description-error" : undefined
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
                    id="package-description-error"
                    role="alert"
                    className="text-sm font-medium text-destructive"
                  >
                    {errors.description.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="mb-5">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Pricing &amp; availability
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Booking totals are calculated by the server from this per-person
                price.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="package-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                label="Price per person (BDT)"
                placeholder="e.g. 950"
                error={errors.pricePerPerson?.message}
                disabled={isSubmitting}
                {...register("pricePerPerson")}
              />

              <FormField
                id="package-min-guests"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                label="Minimum guests"
                placeholder="e.g. 50"
                error={errors.minGuests?.message}
                disabled={isSubmitting}
                {...register("minGuests")}
              />

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="package-additional-info"
                  className="block text-sm font-medium text-foreground"
                >
                  Additional information
                </label>
                <textarea
                  id="package-additional-info"
                  rows={3}
                  placeholder="Setup notes, service duration, or customisation options..."
                  aria-invalid={errors.additionalInfo ? true : undefined}
                  aria-describedby={
                    errors.additionalInfo
                      ? "package-additional-info-error"
                      : undefined
                  }
                  disabled={isSubmitting}
                  className={cn(
                    textareaFieldClass,
                    errors.additionalInfo &&
                      "border-destructive focus:border-destructive focus:ring-destructive/20",
                  )}
                  {...register("additionalInfo")}
                />
                {errors.additionalInfo && (
                  <p
                    id="package-additional-info-error"
                    role="alert"
                    className="text-sm font-medium text-destructive"
                  >
                    {errors.additionalInfo.message}
                  </p>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/60 p-3.5 transition-colors hover:border-primary/40 focus-within:border-primary/50">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 rounded accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  disabled={isSubmitting}
                  {...register("isActive")}
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">
                    Active
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    Active packages are visible to customers browsing CaterPro.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/60 p-3.5 transition-colors hover:border-primary/40 focus-within:border-primary/50">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 rounded accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  disabled={isSubmitting}
                  {...register("isFeatured")}
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">
                    Featured
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    Featured packages can appear on the home page.
                  </span>
                </span>
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-semibold text-foreground">
                  Menu items
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add the dishes included in this catering package.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addMenuItem}
                disabled={isSubmitting}
              >
                <Plus aria-hidden="true" />
                Add menu item
              </Button>
            </div>

            {menuFields.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-border bg-background/50 px-4 py-8 text-center">
                <p className="text-sm font-medium text-foreground">
                  No menu items added yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  You can create the package now and add dishes later, or add them
                  here.
                </p>
              </div>
            ) : (
              <ol className="mt-5 space-y-4">
                {menuFields.map((field, index) => {
                  const itemErrors = errors.menuItems?.[index];

                  return (
                    <li
                      key={field.id}
                      className="rounded-xl border border-border bg-background/50 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-foreground">
                          Menu item {index + 1}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove menu item ${index + 1}`}
                          onClick={() => removeMenuItem(index)}
                          disabled={isSubmitting}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          id={`menu-item-name-${index}`}
                          label="Dish name"
                          placeholder="e.g. Kacchi Biryani"
                          error={itemErrors?.name?.message}
                          disabled={isSubmitting}
                          {...register(`menuItems.${index}.name`)}
                        />

                        <div className="space-y-1.5">
                          <label
                            htmlFor={`menu-item-category-${index}`}
                            className="block text-sm font-medium text-foreground"
                          >
                            Food category
                          </label>
                          <select
                            id={`menu-item-category-${index}`}
                            disabled={isSubmitting}
                            className={cn(
                              selectFieldClass,
                              itemErrors?.foodCategory &&
                                "border-destructive focus:border-destructive focus:ring-destructive/20",
                            )}
                            {...register(`menuItems.${index}.foodCategory`)}
                          >
                            {FOOD_CATEGORIES.map((category) => (
                              <option key={category} value={category}>
                                {category}
                              </option>
                            ))}
                          </select>
                          {itemErrors?.foodCategory?.message && (
                            <p
                              role="alert"
                              className="text-sm font-medium text-destructive"
                            >
                              {itemErrors.foodCategory.message}
                            </p>
                          )}
                        </div>

                        <div className="sm:col-span-2">
                          <Controller
                            control={control}
                            name={`menuItems.${index}.image`}
                            render={({ field }) => (
                              <ImageUploadField
                                id={`menu-item-image-${index}`}
                                label="Dish image"
                                value={field.value ?? ""}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                name={field.name}
                                error={itemErrors?.image?.message}
                                hint="Optional."
                                disabled={isSubmitting}
                                compact
                              />
                            )}
                          />
                        </div>

                        <div className="space-y-1.5 sm:col-span-2">
                          <label
                            htmlFor={`menu-item-description-${index}`}
                            className="block text-sm font-medium text-foreground"
                          >
                            Dish description
                          </label>
                          <textarea
                            id={`menu-item-description-${index}`}
                            rows={2}
                            placeholder="Ingredients, preparation style, or serving notes..."
                            aria-invalid={
                              itemErrors?.description ? true : undefined
                            }
                            aria-describedby={
                              itemErrors?.description
                                ? `menu-item-description-${index}-error`
                                : undefined
                            }
                            disabled={isSubmitting}
                            className={cn(
                              textareaFieldClass,
                              itemErrors?.description &&
                                "border-destructive focus:border-destructive focus:ring-destructive/20",
                            )}
                            {...register(`menuItems.${index}.description`)}
                          />
                          {itemErrors?.description && (
                            <p
                              id={`menu-item-description-${index}-error`}
                              role="alert"
                              className="text-sm font-medium text-destructive"
                            >
                              {itemErrors.description.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {errors.menuItems?.message && (
              <p role="alert" className="mt-3 text-sm font-medium text-destructive">
                {errors.menuItems.message}
              </p>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (onCancel) {
                  onCancel();
                  return;
                }
                router.push(cancelHref);
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <Spinner size="sm" className="text-primary-foreground" />
              ) : (
                <Save aria-hidden="true" />
              )}
              {isSubmitting
                ? mode === "create"
                  ? "Creating package..."
                  : "Saving changes..."
                : mode === "create"
                  ? "Create package"
                  : "Save changes"}
            </Button>
          </div>
        </div>

        <div className="min-w-0 xl:sticky xl:top-6">
          <PackagePreviewPanel
            values={watchedValues}
            categories={categories}
          />
        </div>
      </div>
    </form>
  );
}
