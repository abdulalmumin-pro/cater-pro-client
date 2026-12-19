"use client";

import { useCallback, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import {
  dashboardRoleConfig,
  getActiveDashboardNavItem,
  type DashboardRole,
} from "./navigation";

interface DashboardLayoutProps {
  role: DashboardRole;
  children: ReactNode;
}

export function DashboardLayout({ role, children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const roleConfig = dashboardRoleConfig[role];
  const activeItem = getActiveDashboardNavItem(pathname, role);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => !current);
  }, []);

  const openMobile = useCallback(() => {
    setMobileOpen(true);
  }, []);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div className="flex min-h-dvh w-full flex-1 flex-col bg-muted/35">
      <div className="flex w-full flex-1 items-stretch">
        <Sidebar
          role={role}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          activeItem={activeItem}
          onToggleCollapsed={toggleCollapsed}
          onCloseMobile={closeMobile}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            role={role}
            title={activeItem?.label ?? roleConfig.workspaceLabel}
            mobileNavOpen={mobileOpen}
            onOpenSidebar={openMobile}
          />
          <main
            id="dashboard-content"
            className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
