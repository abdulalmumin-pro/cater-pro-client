import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { dashboardRoleConfig, type DashboardRole } from "./navigation";

interface DashboardPagePlaceholderProps {
  role: DashboardRole;
  title: string;
  description: string;
  icon: LucideIcon;
  plannedFeatures: string[];
  backLink?: {
    label: string;
    href: string;
  };
}

export function DashboardPagePlaceholder({
  role,
  title,
  description,
  icon: Icon,
  plannedFeatures,
  backLink,
}: DashboardPagePlaceholderProps) {
  const roleConfig = dashboardRoleConfig[role];

  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              {roleConfig.workspaceLabel}
            </p>
            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Placeholder page
            </span>
          </div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>

        {backLink && (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="shrink-0 self-start lg:self-auto"
          >
            <Link href={backLink.href}>
              <ArrowLeft aria-hidden="true" />
              {backLink.label}
            </Link>
          </Button>
        )}
      </div>

      <div className="grid w-full gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-accent/50 blur-2xl"
          />
          <div className="relative flex flex-col items-start gap-5">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <div className="max-w-xl space-y-2">
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                This section is ready for its features
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                The route, responsive dashboard shell, and role-based navigation
                are in place. Connect the real data and interactions for this
                page when you are ready to build it out.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
              Layout and navigation complete
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Check className="size-4" aria-hidden="true" />
            </span>
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Planned for this page
            </h2>
          </div>
          <ul className="mt-4 space-y-3">
            {plannedFeatures.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
