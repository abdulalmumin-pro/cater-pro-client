import type { Metadata } from "next";
import { Package } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "All Packages",
};

export const instant = false;

export default function AdminPackagesPage() {
  return (
    <DashboardPagePlaceholder
      role="admin"
      title="Packages"
      description="Review every catering package listed on CaterPro and moderate content."
      icon={Package}
      plannedFeatures={[
        "All package listings",
        "Manager and category filters",
        "Publish and hide controls",
        "Content moderation tools",
      ]}
    />
  );
}
