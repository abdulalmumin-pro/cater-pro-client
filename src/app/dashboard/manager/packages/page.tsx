import type { Metadata } from "next";
import { Package } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "My Packages",
};

export const instant = false;

export default function ManagerPackagesPage() {
  return (
    <DashboardPagePlaceholder
      role="manager"
      title="My Packages"
      description="Create, organize, and update the catering packages customers see on CaterPro."
      icon={Package}
      plannedFeatures={[
        "Package list with search",
        "Published and draft status",
        "Quick edit and preview actions",
        "Delete confirmation flow",
      ]}
    />
  );
}
