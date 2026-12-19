import type { Metadata } from "next";
import { UserCog } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Managers",
};

export const instant = false;

export default function AdminManagersPage() {
  return (
    <DashboardPagePlaceholder
      role="admin"
      title="Managers"
      description="Review catering managers, verify businesses, and manage workspace access."
      icon={UserCog}
      plannedFeatures={[
        "Manager directory",
        "Business verification",
        "Account activation controls",
        "Package and booking overview",
      ]}
    />
  );
}
