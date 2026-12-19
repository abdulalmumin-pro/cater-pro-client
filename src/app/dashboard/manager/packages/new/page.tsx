import type { Metadata } from "next";
import { PackagePlus } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Create Package",
};

export const instant = false;

export default function ManagerNewPackagePage() {
  return (
    <DashboardPagePlaceholder
      role="manager"
      title="Create Package"
      description="Build a new catering package with pricing, menu items, and event details."
      icon={PackagePlus}
      backLink={{
        label: "Back to packages",
        href: "/dashboard/manager/packages",
      }}
      plannedFeatures={[
        "Package name, category, and description",
        "Per-person price and minimum guests",
        "Included menu item selection",
        "Gallery images and live preview",
      ]}
    />
  );
}
