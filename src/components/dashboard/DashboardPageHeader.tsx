import type { ReactNode } from "react";
import { dashboardRoleConfig, type DashboardRole } from "./navigation";

interface DashboardPageHeaderProps {
  role: DashboardRole;
  title: string;
  description: string;
  eyebrow?: string;
  action?: ReactNode;
}

export function DashboardPageHeader({
  role,
  title,
  description,
  eyebrow,
  action,
}: DashboardPageHeaderProps) {
  const roleConfig = dashboardRoleConfig[role];

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          {eyebrow ?? roleConfig.workspaceLabel}
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {action && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {action}
        </div>
      )}
    </div>
  );
}
