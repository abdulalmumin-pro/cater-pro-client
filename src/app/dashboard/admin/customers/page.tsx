import type { Metadata } from "next";
import { Users } from "lucide-react";
import { AdminPendingSection } from "@/components/dashboard/AdminPendingSection";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";

export const metadata: Metadata = {
  title: "Customers",
};

export const instant = false;

export default function AdminCustomersPage() {
  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Customers"
        description="Browse customer accounts and their activity across CaterPro."
      />
      <AdminPendingSection
        title="Customer directory"
        description="Search customer accounts, review their booking history, and manage account access from the admin workspace."
        icon={Users}
        endpointHint="GET /api/admin/customers (admin role required)"
        plannedFeatures={[
          "Browse and search customer accounts",
          "Review booking history for each customer",
          "Inspect account status and contact details",
          "Support account suspension and recovery",
        ]}
      />
    </div>
  );
}
