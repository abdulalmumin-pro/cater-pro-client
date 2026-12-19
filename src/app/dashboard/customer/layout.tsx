import type { ReactNode } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function CustomerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <RoleGuard role="customer">
      <DashboardLayout role="customer">{children}</DashboardLayout>
    </RoleGuard>
  );
}
