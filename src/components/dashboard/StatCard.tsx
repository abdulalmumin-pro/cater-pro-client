import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: ReactNode;
  description?: string;
  icon: LucideIcon;
  tone?: "primary" | "success" | "warning" | "neutral";
  href?: string;
  className?: string;
}

const toneClasses = {
  primary: "bg-primary/10 text-primary ring-primary/15",
  success: "bg-success/10 text-success ring-success/15",
  warning: "bg-warning/10 text-warning ring-warning/15",
  neutral: "bg-muted text-muted-foreground ring-border",
} as const;

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "primary",
  href,
  className,
}: StatCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
            toneClasses[tone],
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      {description && (
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {href && (
        <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
          View details
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </span>
      )}
    </>
  );

  const baseClassName = cn(
    "flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-xs",
    href &&
      "transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={baseClassName}>
        {content}
      </Link>
    );
  }

  return <div className={baseClassName}>{content}</div>;
}
