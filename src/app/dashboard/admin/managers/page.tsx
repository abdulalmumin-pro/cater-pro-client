import type { Metadata } from "next";
import { UserCog } from "lucide-react";
import { AdminPendingSection } from "@/components/dashboard/AdminPendingSection";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";

export const metadata: Metadata = {
  title: "Managers",
};

export const instant = false;

export default function AdminManagersPage() {
  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Managers"
        description="Oversee catering manager accounts and the packages they publish."
      />
      <AdminPendingSection
        title="Manager directory"
        description="Search manager accounts, review their package catalogs, and manage access when admin endpoints are available."
        icon={UserCog}
        endpointHint="GET /api/admin/managers (admin role required)"
        plannedFeatures={[
          "Browse and search manager accounts",
          "Review each manager's packages and booking activity",
          "Inspect business profile and contact details",
          "Approve, pause, or restore manager accounts",
        ]}
      />
    </div>
  );
}
