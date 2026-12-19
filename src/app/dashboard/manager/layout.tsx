import type { ReactNode } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function ManagerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <RoleGuard role="manager">
      <DashboardLayout role="manager">{children}</DashboardLayout>
    </RoleGuard>
  );
}
