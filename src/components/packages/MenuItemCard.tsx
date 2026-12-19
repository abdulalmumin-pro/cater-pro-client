import { UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MenuItemCardProps {
  name: string;
  description: string;
  foodCategory: string;
  image?: string | null;
  className?: string;
}

export function MenuItemCard({
  name,
  description,
  foodCategory,
  image,
  className,
}: MenuItemCardProps) {
  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card",
        className,
      )}
    >
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-border bg-accent/40">
        {image ? (
          <div
            role="img"
            aria-label={`${name} dish`}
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
            <span className="flex size-11 items-center justify-center rounded-xl bg-card text-primary shadow-card">
              <UtensilsCrossed className="size-5" />
            </span>
          </div>
        )}

        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-card/95 px-2.5 py-1 text-[0.7rem] font-semibold text-primary shadow-xs backdrop-blur-sm">
          {foodCategory}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-heading text-lg font-semibold tracking-tight text-foreground">
          {name}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {description || "A delicious addition to this catering menu."}
        </p>
      </div>
    </article>
  );
}
