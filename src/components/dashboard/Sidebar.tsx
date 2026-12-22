"use client";

import { useEffect } from "react";
import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  dashboardNavItems,
  dashboardRoleConfig,
  type DashboardNavItem,
  type DashboardRole,
} from "./navigation";

interface SidebarProps {
  role: DashboardRole;
  collapsed: boolean;
  mobileOpen: boolean;
  activeItem: DashboardNavItem | null;
  onToggleCollapsed: () => void;
  onCloseMobile: () => void;
}

interface SidebarContentProps {
  role: DashboardRole;
  collapsed: boolean;
  mobile?: boolean;
  activeItem: DashboardNavItem | null;
  onToggleCollapsed: () => void;
  onNavigate?: () => void;
}

function SidebarContent({
  role,
  collapsed,
  mobile = false,
  activeItem,
  onToggleCollapsed,
  onNavigate,
}: SidebarContentProps) {
  const roleConfig = dashboardRoleConfig[role];
  const WorkspaceIcon = roleConfig.icon;
  const items = dashboardNavItems[role];

  return (
    <>
      <div
        className={cn(
          "flex min-h-16 items-center gap-3 border-b border-border px-4 py-3",
          collapsed && "justify-center px-2",
        )}
      >
        <Link
          href="/"
          onClick={onNavigate}
          aria-label="CaterPro — go to homepage"
          title={collapsed ? "CaterPro — go to homepage" : undefined}
          className={cn(
            "flex min-w-0 items-center gap-3 rounded-xl transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
            collapsed ? "justify-center" : "flex-1",
          )}
        >
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15"
            title={collapsed ? roleConfig.workspaceLabel : undefined}
          >
            <WorkspaceIcon className="size-5" aria-hidden="true" />
          </span>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                CaterPro
              </p>
              <p className="truncate font-heading text-base font-semibold text-foreground">
                {roleConfig.workspaceLabel}
              </p>
            </div>
          )}
        </Link>
        {mobile && (
          <button
            type="button"
            aria-label="Close dashboard navigation"
            onClick={onNavigate}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label={`${roleConfig.label} dashboard navigation`}
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4"
      >
        {!collapsed && (
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Menu
          </p>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeItem?.href === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                collapsed && "justify-center px-0",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-5 shrink-0 transition-colors",
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground group-hover:text-foreground",
                )}
                aria-hidden="true"
              />
              {!collapsed && (
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
              )}
              {!collapsed && active && (
                <span
                  className="size-1.5 shrink-0 rounded-full bg-primary-foreground/80"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        {!mobile && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : undefined}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              collapsed && "justify-center px-0",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-5 shrink-0" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose
                  className="size-5 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">Collapse sidebar</span>
              </>
            )}
          </button>
        )}
        {mobile && !collapsed && (
          <p className="px-2 text-xs leading-relaxed text-muted-foreground">
            {roleConfig.description}
          </p>
        )}
      </div>
    </>
  );
}

export function Sidebar({
  role,
  collapsed,
  mobileOpen,
  activeItem,
  onToggleCollapsed,
  onCloseMobile,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobile();
    };
    const handlePopState = () => onCloseMobile();

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      <aside
        aria-label="Dashboard sidebar"
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 ease-out lg:flex",
          collapsed ? "w-20" : "w-72",
        )}
      >
        <SidebarContent
          role={role}
          collapsed={collapsed}
          activeItem={activeItem}
          onToggleCollapsed={onToggleCollapsed}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close dashboard navigation"
            tabIndex={-1}
            onClick={onCloseMobile}
            className="absolute inset-0 h-full w-full cursor-default bg-foreground/45 backdrop-blur-[2px]"
          />
          <aside
            id="dashboard-mobile-sidebar"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation"
            className="absolute inset-y-0 left-0 flex w-[min(19rem,86vw)] flex-col border-r border-border bg-card shadow-lg animate-in slide-in-from-left duration-200"
          >
            <SidebarContent
              role={role}
              collapsed={false}
              mobile
              activeItem={activeItem}
              onToggleCollapsed={onToggleCollapsed}
              onNavigate={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  );
}
