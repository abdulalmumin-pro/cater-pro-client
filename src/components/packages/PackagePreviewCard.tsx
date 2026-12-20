"use client";

import { Eye, Sparkles, Users, UtensilsCrossed } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface PackagePreviewMenuItem {
  name?: string;
  description?: string;
  foodCategory?: string;
  image?: string;
}

export interface PackagePreviewValues {
  name?: string;
  description?: string;
  categoryId?: string;
  image?: string;
  pricePerPerson?: string;
  minGuests?: string;
  additionalInfo?: string;
  isActive?: boolean;
  isFeatured?: boolean;
  menuItems?: PackagePreviewMenuItem[];
}

export interface PackagePreviewCategory {
  _id: string;
  name: string;
}

interface PackagePreviewCardProps {
  values: PackagePreviewValues;
  categories: PackagePreviewCategory[];
  className?: string;
}

export function PackagePreviewCard({
  values,
  categories,
  className,
}: PackagePreviewCardProps) {
  const selectedCategory = categories.find(
    (category) => category._id === values.categoryId,
  );

  const name = values.name?.trim() || "Your package name";
  const description =
    values.description?.trim() ||
    "Describe the experience, servings, and occasion to see it come alive here.";
  const image = values.image?.trim() ?? "";

  const price = Number(values.pricePerPerson);
  const hasPrice =
    Boolean(values.pricePerPerson?.trim()) &&
    Number.isFinite(price) &&
    price > 0;

  const guests = Number(values.minGuests);
  const hasGuests =
    Boolean(values.minGuests?.trim()) &&
    Number.isInteger(guests) &&
    guests > 0;

  const menuItems = (values.menuItems ?? []).map((item, index) => ({
    key: index,
    name: item.name?.trim() ?? "",
    description: item.description?.trim() ?? "",
    foodCategory: item.foodCategory?.trim() || "Other",
    image: item.image?.trim() ?? "",
  }));

  const filledMenuItems = menuItems.filter(
    (item) => item.name || item.description || item.image,
  );

  const isActive = values.isActive ?? true;
  const isFeatured = values.isFeatured ?? false;

  return (
    <article
      aria-label="Live package preview"
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-card shadow-xs",
        className,
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-accent/40">
        {image ? (
          <div
            role="img"
            aria-label={`${name} cover preview`}
            className="size-full bg-cover bg-center"
            style={{
              backgroundImage: `url("${image.replace(/"/g, "%22")}")`,
            }}
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex size-full items-center justify-center bg-accent/60"
          >
            <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-primary shadow-card">
              <UtensilsCrossed className="size-6" />
            </span>
          </div>
        )}

        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-card/95 px-3 py-1 text-xs font-semibold text-primary shadow-xs backdrop-blur-sm">
          {selectedCategory?.name || "Catering"}
        </span>

        {isFeatured && (
          <span className="absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide text-accent-foreground shadow-xs">
            Featured
          </span>
        )}
      </div>

      <div className="p-5">
        <h3 className="line-clamp-2 font-heading text-xl font-semibold tracking-tight text-foreground">
          {name}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Users className="size-3.5 shrink-0" aria-hidden="true" />
            {hasGuests
              ? `Minimum ${guests} guests`
              : "Minimum guests not set"}
          </p>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wide",
              isActive
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground",
            )}
          >
            {isActive ? "Active" : "Hidden"}
          </span>
        </div>

        <div className="mt-5 border-t border-border/70 pt-4">
          {hasPrice ? (
            <p className="flex items-baseline gap-1">
              <span className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                {formatCurrency(price)}
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                / person
              </span>
            </p>
          ) : (
            <p className="font-heading text-base font-semibold text-muted-foreground">
              Set a price per person
            </p>
          )}
        </div>

        {filledMenuItems.length > 0 && (
          <div className="mt-5 border-t border-border/70 pt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Menu items ({menuItems.length})
            </p>
            <ul className="mt-3 max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {menuItems.map((item) => (
                <li key={item.key} className="flex items-start gap-2.5">
                  {item.image ? (
                    <div
                      role="img"
                      aria-label={`${item.name || "Dish"} preview`}
                      className="size-10 shrink-0 rounded-md border border-border bg-accent/40 bg-cover bg-center"
                      style={{
                        backgroundImage: `url("${item.image.replace(/"/g, "%22")}")`,
                      }}
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.name || "Untitled dish"}
                      </p>
                      <span className="rounded-full bg-accent/70 px-2 py-0.5 text-[0.65rem] font-semibold text-foreground">
                        {item.foodCategory}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {values.additionalInfo?.trim() && (
          <div className="mt-5 border-t border-border/70 pt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Additional information
            </p>
            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
              {values.additionalInfo.trim()}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}

export function PackagePreviewPanel({
  values,
  categories,
}: {
  values: PackagePreviewValues;
  categories: PackagePreviewCategory[];
}) {
  return (
    <aside aria-label="Package live preview" className="space-y-3">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Eye className="size-4" aria-hidden="true" />
        </span>
        <div>
          <p className="flex items-center gap-1.5 font-heading text-base font-semibold text-foreground">
            Live preview
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            This is how customers will see your package card. It updates as you
            type.
          </p>
        </div>
      </div>
      <PackagePreviewCard values={values} categories={categories} />
    </aside>
  );
}
