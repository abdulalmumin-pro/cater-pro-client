import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminPendingSectionProps {
  title: string;
  description: string;
  icon: LucideIcon;
  plannedFeatures: string[];
  endpointHint: string;
}

export function AdminPendingSection({
  title,
  description,
  icon: Icon,
  plannedFeatures,
  endpointHint,
}: AdminPendingSectionProps) {
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mt-5 font-heading text-2xl font-semibold tracking-tight text-foreground">
          {title} API is not connected yet
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description} The client page is ready, but the server does not
          expose the required admin endpoint yet, so live records cannot be
          loaded without showing placeholder data.
        </p>
        <p className="mt-4 rounded-xl border border-border bg-background/60 p-3.5 font-mono text-xs text-muted-foreground">
          Expected backend: {endpointHint}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/admin">
              <ArrowLeft aria-hidden="true" />
              Back to overview
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/admin/categories">
              Manage categories
            </Link>
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <h2 className="font-heading text-lg font-semibold text-foreground">
          Ready to wire when available
        </h2>
        <ul className="mt-4 space-y-3">
          {plannedFeatures.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
            >
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                <Check className="size-3.5" aria-hidden="true" />
              </span>
              {feature}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
