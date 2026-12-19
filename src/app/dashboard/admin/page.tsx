import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export const instant = false;

export default function AdminOverviewPage() {
  return (
    <DashboardPagePlaceholder
      role="admin"
      title="Overview"
      description="Keep an eye on platform growth, users, packages, and booking activity."
      icon={LayoutDashboard}
      plannedFeatures={[
        "Platform summary metrics",
        "Recent booking activity",
        "New user registrations",
        "Items awaiting review",
      ]}
    />
  );
}
