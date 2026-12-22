"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarCheck,
  Globe,
  Info,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  Tag,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { BookingForm } from "@/components/packages/BookingForm";
import { MenuItemCard } from "@/components/packages/MenuItemCard";
import { PackageReviews } from "@/components/packages/PackageReviews";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Skeleton } from "@/components/shared/Skeleton";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

interface MenuItem {
  key: string;
  name: string;
  description: string;
  foodCategory: string;
  image: string | null;
}

interface ManagerInfo {
  name: string | null;
  businessName: string | null;
  businessDescription: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  area: string | null;
  city: string | null;
  website: string | null;
  image: string | null;
}

interface PackageDetail {
  id: string;
  name: string;
  description: string;
  image: string | null;
  categoryId: string | null;
  categoryName: string | null;
  pricePerPerson: number | null;
  minGuests: number | null;
  additionalInfo: string;
  menuItems: MenuItem[];
  manager: ManagerInfo | null;
}

interface GalleryImage {
  src: string;
  label: string;
  kind: "package" | "menu";
}

interface MenuGroup {
  category: string;
  items: MenuItem[];
}

type DetailsState =
  | { status: "loading" }
  | { status: "success"; pkg: PackageDetail }
  | { status: "error"; message: string; notFound: boolean };

const FOOD_CATEGORY_ORDER = [
  "main course",
  "appetizer",
  "dessert",
  "beverage",
  "other",
] as const;

const priceFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

const guestFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

function formatPrice(value: number) {
  return priceFormatter.format(value);
}

function getString(
  record: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function getNumber(
  record: Record<string, unknown>,
  keys: string[],
): number | null {
  for (const key of keys) {
    const parsed = toFiniteNumber(record[key]);
    if (parsed !== null) {
      return parsed;
    }
  }
  return null;
}

function extractRecord(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  const record = payload as Record<string, unknown>;
  const data = record.data;

  if (data && typeof data === "object" && !Array.isArray(data)) {
    return data as Record<string, unknown>;
  }

  return record;
}

function extractList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  const record = payload as Record<string, unknown>;
  if (Array.isArray(record.data)) return record.data;
  if (Array.isArray(record.categories)) return record.categories;
  if (Array.isArray(record.items)) return record.items;

  return [];
}

function buildCategoryMap(payload: unknown): Map<string, string> {
  const map = new Map<string, string>();

  for (const item of extractList(payload)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;

    const record = item as Record<string, unknown>;
    const id = getString(record, ["_id", "id"]);
    const slug = getString(record, ["slug"]);
    const name = getString(record, ["name", "title"]);

    if (!name) continue;
    if (id) map.set(id, name);
    if (slug) map.set(slug, name);
  }

  return map;
}

function getCategoryInfo(record: Record<string, unknown>) {
  let categoryId = getString(record, ["categoryId"]);
  let categoryName = getString(record, ["categoryName", "categoryLabel"]);

  const rawCategoryId = record.categoryId;
  if (
    rawCategoryId &&
    typeof rawCategoryId === "object" &&
    !Array.isArray(rawCategoryId)
  ) {
    const nested = rawCategoryId as Record<string, unknown>;
    categoryId = getString(nested, ["_id", "id"]) ?? categoryId;
    categoryName = categoryName ?? getString(nested, ["name", "title"]);
  } else if (typeof rawCategoryId === "string" && rawCategoryId.trim()) {
    categoryId = rawCategoryId.trim();
  }

  const rawCategory = record.category;
  if (
    rawCategory &&
    typeof rawCategory === "object" &&
    !Array.isArray(rawCategory)
  ) {
    const nested = rawCategory as Record<string, unknown>;
    categoryName = categoryName ?? getString(nested, ["name", "title"]);
    categoryId = categoryId ?? getString(nested, ["_id", "id"]);
  } else if (typeof rawCategory === "string" && rawCategory.trim()) {
    if (!categoryName) {
      categoryName = rawCategory.trim();
    }
  }

  return { categoryId, categoryName };
}

function normalizeMenuItem(
  value: unknown,
  index: number,
): MenuItem | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const name = getString(record, ["name", "title"]);
  if (!name) return null;

  const id = getString(record, ["_id", "id"]);
  const foodCategory =
    getString(record, ["foodCategory", "category", "categoryName"]) ?? "Other";

  return {
    key: id ?? `${name}-${index}`,
    name,
    description: getString(record, ["description"]) ?? "",
    foodCategory,
    image: getString(record, ["image", "imageUrl"]),
  };
}

function normalizeManager(value: unknown): ManagerInfo | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const manager: ManagerInfo = {
    name: getString(record, ["name", "fullName"]),
    businessName: getString(record, ["businessName", "companyName"]),
    businessDescription: getString(record, [
      "businessDescription",
      "description",
    ]),
    email: getString(record, ["email"]),
    phone: getString(record, ["phone", "phoneNumber"]),
    address: getString(record, ["address"]),
    area: getString(record, ["area"]),
    city: getString(record, ["city"]),
    website: getString(record, ["website"]),
    image: getString(record, ["image", "avatar"]),
  };

  const hasAnyDetail = Object.values(manager).some(Boolean);
  return hasAnyDetail ? manager : null;
}

function normalizePackageDetail(
  record: Record<string, unknown>,
  categoryMap: Map<string, string>,
  fallbackId: string,
): PackageDetail | null {
  const name = getString(record, ["name", "title"]);
  if (!name) return null;

  const id = getString(record, ["_id", "id"]) ?? fallbackId;
  const { categoryId, categoryName } = getCategoryInfo(record);
  const rawMenuItems = Array.isArray(record.menuItems) ? record.menuItems : [];
  const menuItems = rawMenuItems
    .map((item, index) => normalizeMenuItem(item, index))
    .filter((item): item is MenuItem => item !== null);

  return {
    id,
    name,
    description:
      getString(record, ["description", "shortDescription", "summary"]) ?? "",
    image: getString(record, ["image", "imageUrl", "coverImage"]),
    categoryId,
    categoryName:
      categoryName ?? (categoryId ? categoryMap.get(categoryId) ?? null : null),
    pricePerPerson: getNumber(record, ["pricePerPerson", "price"]),
    minGuests: getNumber(record, ["minGuests", "minimumGuests"]),
    additionalInfo: getString(record, ["additionalInfo"]) ?? "",
    menuItems,
    manager: normalizeManager(record.manager),
  };
}

function getFoodCategoryRank(category: string) {
  const index = FOOD_CATEGORY_ORDER.indexOf(
    category.toLowerCase() as (typeof FOOD_CATEGORY_ORDER)[number],
  );
  return index === -1 ? FOOD_CATEGORY_ORDER.length : index;
}

function groupMenuItems(items: MenuItem[]): MenuGroup[] {
  const groups = new Map<string, MenuItem[]>();

  for (const item of items) {
    const category = item.foodCategory.trim() || "Other";
    const existing = groups.get(category);
    if (existing) {
      existing.push(item);
    } else {
      groups.set(category, [item]);
    }
  }

  return Array.from(groups.entries())
    .sort(([first], [second]) => {
      const rankDifference =
        getFoodCategoryRank(first) - getFoodCategoryRank(second);
      if (rankDifference !== 0) return rankDifference;
      return first.localeCompare(second);
    })
    .map(([category, groupItems]) => ({ category, items: groupItems }));
}

function buildGallery(pkg: PackageDetail): GalleryImage[] {
  const images: GalleryImage[] = [];
  const seen = new Set<string>();

  function addImage(
    source: string | null,
    label: string,
    kind: GalleryImage["kind"],
  ) {
    const trimmed = source?.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    images.push({ src: trimmed, label, kind });
  }

  addImage(pkg.image, pkg.name, "package");
  for (const item of pkg.menuItems) {
    addImage(item.image, item.name, "menu");
  }

  return images;
}

function getInitials(name: string) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return initials || "C";
}

function buildLocationLine(manager: ManagerInfo) {
  const parts = [manager.address, manager.area, manager.city]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));
  const uniqueParts: string[] = [];

  for (const part of parts) {
    const isDuplicate = uniqueParts.some((existing) =>
      existing.toLowerCase().includes(part.toLowerCase()),
    );
    if (!isDuplicate) {
      uniqueParts.push(part);
    }
  }

  return uniqueParts.join(", ");
}

function getWebsiteHref(website: string) {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

function getWebsiteLabel(website: string) {
  return website.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

function BackLink() {
  return (
    <Link
      href="/packages"
      className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      All packages
    </Link>
  );
}

function PackageGallery({
  images,
  packageName,
  activeIndex,
  onSelect,
}: {
  images: GalleryImage[];
  packageName: string;
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/10] w-full items-center justify-center rounded-2xl border border-border bg-accent/40">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-card text-primary shadow-card">
          <UtensilsCrossed className="size-7" aria-hidden="true" />
        </span>
      </div>
    );
  }

  const activeImage = images[activeIndex] ?? images[0];

  return (
    <div className="min-w-0">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-accent/40 shadow-xs">
        <div
          role="img"
          aria-label={
            activeImage.kind === "package"
              ? `${activeImage.label} catering package`
              : `${activeImage.label} dish`
          }
          className="size-full bg-cover bg-center"
          style={{
            backgroundImage: `url("${activeImage.src.replace(/"/g, "%22")}")`,
          }}
        />
        <span className="absolute left-4 top-4 rounded-full bg-card/95 px-3 py-1 text-xs font-semibold text-primary shadow-xs backdrop-blur-sm">
          {activeImage.kind === "package" ? "Package photo" : "Menu highlight"}
        </span>
        {images.length > 1 && (
          <span className="absolute right-4 top-4 rounded-full bg-foreground/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            {activeIndex + 1} / {images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div
          role="group"
          aria-label={`${packageName} image gallery`}
          className="relative mt-3 flex gap-3 overflow-x-auto rounded-lg pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {images.map((image, index) => (
            <button
              key={`${image.src}-${index}`}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Show ${
                image.kind === "package" ? "package photo" : image.label
              }`}
              aria-pressed={index === activeIndex}
              className={cn(
                "relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 bg-accent/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                index === activeIndex
                  ? "border-primary shadow-xs"
                  : "border-transparent opacity-80 hover:border-primary/40 hover:opacity-100",
              )}
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: `url("${image.src.replace(/"/g, "%22")}")`,
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CardHeading({
  icon,
  eyebrow,
  title,
}: {
  icon: ReactNode;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </span>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          {eyebrow}
        </p>
        <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
          {title}
        </h3>
      </div>
    </div>
  );
}

function AdditionalInfoCard({ additionalInfo }: { additionalInfo: string }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-xs">
      <CardHeading
        icon={<Info className="size-5" aria-hidden="true" />}
        eyebrow="Good to know"
        title="Additional information"
      />
      <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
        {additionalInfo ||
          "No additional information has been provided for this package. Send a booking request to ask the caterer about setup, staffing, or customization options."}
      </p>
    </article>
  );
}

function ManagerCard({ manager }: { manager: ManagerInfo | null }) {
  const displayName =
    manager?.businessName ?? manager?.name ?? "Catering partner";
  const locationLine = manager ? buildLocationLine(manager) : "";
  const phoneHref = manager?.phone
    ? `tel:${manager.phone.replace(/[^\d+]/g, "")}`
    : null;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-xs">
      <CardHeading
        icon={<Building2 className="size-5" aria-hidden="true" />}
        eyebrow="Your caterer"
        title="Caterer & business"
      />

      {manager ? (
        <>
          <div className="mt-5 flex items-center gap-4">
            {manager.image ? (
              <div
                role="img"
                aria-label={`${displayName} profile photo`}
                className="size-16 shrink-0 rounded-xl border border-border bg-accent/40 bg-cover bg-center"
                style={{
                  backgroundImage: `url("${manager.image.replace(/"/g, "%22")}")`,
                }}
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-heading text-lg font-semibold text-primary"
              >
                {getInitials(displayName)}
              </span>
            )}
            <div className="min-w-0">
              <p className="font-heading text-lg font-semibold tracking-tight text-foreground">
                {displayName}
              </p>
              {manager.businessName && manager.name && (
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Managed by {manager.name}
                </p>
              )}
            </div>
          </div>

          {manager.businessDescription && (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {manager.businessDescription}
            </p>
          )}

          <ul className="mt-5 space-y-3 border-t border-border/70 pt-4 text-sm">
            {locationLine && (
              <li className="flex items-start gap-2.5 text-muted-foreground">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{locationLine}</span>
              </li>
            )}

            {manager.phone && phoneHref && (
              <li>
                <a
                  href={phoneHref}
                  className="inline-flex items-start gap-2.5 rounded-sm text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <Phone
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{manager.phone}</span>
                </a>
              </li>
            )}

            {manager.email && (
              <li>
                <a
                  href={`mailto:${manager.email}`}
                  className="inline-flex items-start gap-2.5 break-all rounded-sm text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <Mail
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{manager.email}</span>
                </a>
              </li>
            )}

            {manager.website && (
              <li>
                <a
                  href={getWebsiteHref(manager.website)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-2.5 break-all rounded-sm text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <Globe
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{getWebsiteLabel(manager.website)}</span>
                </a>
              </li>
            )}
          </ul>
        </>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Caterer details are not available for this package yet. Send a booking
          request and our team will connect you with the caterer.
        </p>
      )}
    </article>
  );
}

function PackageDetailContent({ pkg }: { pkg: PackageDetail }) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  const galleryImages = useMemo(() => buildGallery(pkg), [pkg]);
  const menuGroups = useMemo(() => groupMenuItems(pkg.menuItems), [pkg]);
  const activeImageIndex =
    galleryImages.length > 0
      ? Math.min(selectedImage, galleryImages.length - 1)
      : 0;

  const price =
    typeof pkg.pricePerPerson === "number" &&
    Number.isFinite(pkg.pricePerPerson)
      ? pkg.pricePerPerson
      : null;
  const minGuests =
    typeof pkg.minGuests === "number" && Number.isFinite(pkg.minGuests)
      ? pkg.minGuests
      : null;
  const menuItemCount = pkg.menuItems.length;

  return (
    <div>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
      >
        <BackLink />
        <span aria-hidden="true" className="text-border">
          /
        </span>
        <span className="max-w-full truncate">{pkg.name}</span>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
        <PackageGallery
          images={galleryImages}
          packageName={pkg.name}
          activeIndex={activeImageIndex}
          onSelect={setSelectedImage}
        />

        <div className="min-w-0 flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {pkg.categoryName ?? "Catering package"}
            </span>
            {pkg.manager?.businessName && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <Building2 className="size-3.5" aria-hidden="true" />
                {pkg.manager.businessName}
              </span>
            )}
          </div>

          <h1 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            {pkg.name}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {pkg.description ||
              "A thoughtfully curated catering package for your next gathering."}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Tag
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                Price per person
              </dt>
              <dd className="mt-2 flex flex-wrap items-baseline gap-1 font-heading text-2xl font-semibold tracking-tight text-foreground">
                {price !== null ? (
                  <>
                    <span>৳{formatPrice(price)}</span>
                    <span className="font-sans text-xs font-medium text-muted-foreground">
                      / person
                    </span>
                  </>
                ) : (
                  "On request"
                )}
              </dd>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Users
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                Minimum guests
              </dt>
              <dd className="mt-2 flex flex-wrap items-baseline gap-1 font-heading text-2xl font-semibold tracking-tight text-foreground">
                {minGuests !== null ? (
                  <>
                    <span>{guestFormatter.format(minGuests)}</span>
                    <span className="font-sans text-xs font-medium text-muted-foreground">
                      guests
                    </span>
                  </>
                ) : (
                  <span className="font-sans text-base font-semibold">
                    Flexible
                  </span>
                )}
              </dd>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <UtensilsCrossed
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                Menu items
              </dt>
              <dd className="mt-2 flex flex-wrap items-baseline gap-1 font-heading text-2xl font-semibold tracking-tight text-foreground">
                <span>{guestFormatter.format(menuItemCount)}</span>
                <span className="font-sans text-xs font-medium text-muted-foreground">
                  {menuItemCount === 1 ? "dish" : "dishes"}
                </span>
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <Button
              type="button"
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => setIsBookingOpen(true)}
            >
              <CalendarCheck aria-hidden="true" />
              Book This Package
            </Button>
            <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
              Send a booking request with your event details. No payment is
              required now.
            </p>
          </div>
        </div>
      </div>

      <section aria-label="Included menu" className="mt-12 sm:mt-16">
        <SectionHeading
          eyebrow="Included menu"
          title="Everything included in this package"
          description={
            menuItemCount > 0
              ? `Explore all ${menuItemCount} ${
                  menuItemCount === 1 ? "dish" : "dishes"
                } included in the package, grouped by course.`
              : "The menu for this package has not been added yet."
          }
          headingLevel="h2"
        />

        {menuGroups.length > 0 ? (
          <div className="mt-8 space-y-8">
            {menuGroups.map((group) => (
              <div key={group.category}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <UtensilsCrossed
                      className="size-4"
                      aria-hidden="true"
                    />
                  </span>
                  <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                    {group.category}
                  </h3>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                    {group.items.length}{" "}
                    {group.items.length === 1 ? "item" : "items"}
                  </span>
                </div>

                <ul className="mt-4 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((item) => (
                    <li key={item.key} className="h-full">
                      <MenuItemCard
                        name={item.name}
                        description={item.description}
                        foodCategory={item.foodCategory}
                        image={item.image}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            className="mt-8"
            icon={<UtensilsCrossed className="size-6" aria-hidden="true" />}
            title="Menu coming soon"
            description="The caterer is still preparing the menu items for this package. Check back soon or send a booking request to ask for details."
          />
        )}
      </section>

      <section
        aria-label="Additional information and caterer"
        className="mt-12 sm:mt-16"
      >
        <SectionHeading
          eyebrow="More details"
          title="Additional info & your caterer"
          headingLevel="h2"
        />
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <AdditionalInfoCard additionalInfo={pkg.additionalInfo} />
          <ManagerCard manager={pkg.manager} />
        </div>
      </section>

      <PackageReviews packageId={pkg.id} />

      <BookingForm
        open={isBookingOpen}
        onOpenChange={setIsBookingOpen}
        packageId={pkg.id}
        packageName={pkg.name}
        pricePerPerson={price}
        minGuests={minGuests}
      />
    </div>
  );
}

export function PackageDetailsSkeleton() {
  return (
    <div aria-label="Loading package details" aria-busy="true">
      <Skeleton className="h-4 w-32" />

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
        <div className="min-w-0">
          <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
          <div className="mt-3 flex gap-3 overflow-hidden">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-24 shrink-0 rounded-lg" />
            ))}
          </div>
        </div>

        <div className="min-w-0 flex flex-col justify-center space-y-4">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-24 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-11 w-full rounded-lg sm:w-48" />
        </div>
      </div>

      <div className="mt-12 space-y-4 sm:mt-16">
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-64 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export interface PackageDetailsProps {
  packageId: string;
}

export function PackageDetails({ packageId }: PackageDetailsProps) {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const [state, setState] = useState<DetailsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const isAuthenticated = Boolean(session?.user);
  const role = session?.user?.role?.toString().toLowerCase() ?? "";
  const isCustomer = isAuthenticated && role === "customer";

  useEffect(() => {
    if (isSessionPending || isAuthenticated) return;

    const returnPath = `/packages/${encodeURIComponent(packageId)}`;
    router.replace(`/login?redirect=${encodeURIComponent(returnPath)}`);
  }, [isAuthenticated, isSessionPending, packageId, router]);

  useEffect(() => {
    if (!isCustomer) return;

    let active = true;

    async function loadPackage() {
      try {
        const [packagePayload, categoryPayload] = await Promise.all([
          api.get<unknown>(`/packages/${encodeURIComponent(packageId)}`, {
            token: null,
            cache: "no-store",
          }),
          api
            .get<unknown>("/categories", {
              token: null,
              cache: "no-store",
            })
            .catch(() => null),
        ]);
        if (!active) return;

        const record = extractRecord(packagePayload);
        const categoryMap = buildCategoryMap(categoryPayload);
        const pkg = record
          ? normalizePackageDetail(record, categoryMap, packageId)
          : null;

        if (!pkg) {
          setState({
            status: "error",
            message:
              "This package could not be loaded or is no longer available.",
            notFound: true,
          });
          return;
        }

        setState({ status: "success", pkg });
      } catch (error) {
        if (!active) return;

        const status = error instanceof ApiError ? error.status : 0;
        const message =
          error instanceof Error && error.message.trim()
            ? error.message
            : "We couldn't load this package. Please try again.";

        setState({
          status: "error",
          message,
          notFound: status === 404 || status === 400,
        });
      }
    }

    void loadPackage();

    return () => {
      active = false;
    };
  }, [attempt, isCustomer, packageId]);

  const handleRetry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }, []);

  if (isSessionPending) {
    return <PackageDetailsSkeleton />;
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
        <Spinner size="md" />
        <p>Redirecting to sign in...</p>
      </div>
    );
  }

  if (!isCustomer) {
    return (
      <EmptyState
        className="mx-auto max-w-2xl"
        icon={<ShieldAlert className="size-6" aria-hidden="true" />}
        title="Customer account required"
        description="Package details and booking are available to customer accounts. Sign in with a customer account to continue."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/packages">Browse packages</Link>
          </Button>
        }
      />
    );
  }

  if (state.status === "loading") {
    return <PackageDetailsSkeleton />;
  }

  if (state.status === "error") {
    return (
      <div>
        <BackLink />
        <ErrorState
          className="mt-6"
          title={
            state.notFound
              ? "Package not found"
              : "We couldn't load this package"
          }
          description={state.message}
          onRetry={state.notFound ? undefined : handleRetry}
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/packages">Browse packages</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return <PackageDetailContent pkg={state.pkg} />;
}
