import type { ReactNode } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <RoleGuard role="admin">
      <DashboardLayout role="admin">{children}</DashboardLayout>
    </RoleGuard>
  );
}
