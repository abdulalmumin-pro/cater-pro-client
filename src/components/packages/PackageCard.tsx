import Link from "next/link";
import { ArrowUpRight, Users, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PackageCardProps {
  id?: string | null;
  href?: string;
  name: string;
  description: string;
  image?: string | null;
  pricePerPerson?: number | null;
  minGuests?: number | null;
  categoryName?: string | null;
  className?: string;
}

const priceFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

function formatPrice(price: number) {
  return priceFormatter.format(price);
}

export function PackageCard({
  id,
  href,
  name,
  description,
  image,
  pricePerPerson,
  minGuests,
  categoryName,
  className,
}: PackageCardProps) {
  const detailsHref =
    href ??
    (id ? `/packages/${encodeURIComponent(id)}` : "/packages");

  const hasPrice =
    typeof pricePerPerson === "number" && Number.isFinite(pricePerPerson);

  const hasMinGuests =
    typeof minGuests === "number" && Number.isFinite(minGuests);

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card",
        className,
      )}
    >
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-border bg-accent/40">
        {image ? (
          <div
            role="img"
            aria-label={`${name} catering package`}
            className="size-full bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.04]"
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
          {categoryName || "Catering"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex-1">
          <h3 className="line-clamp-2 font-heading text-xl font-semibold tracking-tight text-foreground">
            {name}
          </h3>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {description ||
              "A thoughtfully curated catering package for your next gathering."}
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Users className="size-3.5 shrink-0" aria-hidden="true" />
            {hasMinGuests
              ? `Minimum ${minGuests} guests`
              : "Guest count on request"}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border/70 pt-4">
          {hasPrice ? (
            <p className="flex items-baseline gap-1">
              <span className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                ৳{formatPrice(pricePerPerson)}
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                / person
              </span>
            </p>
          ) : (
            <p className="font-heading text-base font-semibold text-foreground">
              Price on request
            </p>
          )}

          <Link
            href={detailsHref}
            className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            View Details
            <ArrowUpRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
