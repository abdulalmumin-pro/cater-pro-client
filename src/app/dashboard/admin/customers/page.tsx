import type { Metadata } from "next";
import { Users } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Customers",
};

export const instant = false;

export default function AdminCustomersPage() {
  return (
    <DashboardPagePlaceholder
      role="admin"
      title="Customers"
      description="View and manage customer accounts, booking history, and account status."
      icon={Users}
      plannedFeatures={[
        "Searchable customer directory",
        "Account status controls",
        "Booking history view",
        "Contact details panel",
      ]}
    />
  );
}
