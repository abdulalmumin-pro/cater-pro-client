import type { Metadata } from "next";
import { UtensilsCrossed } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Browse Packages",
};

export const instant = false;

export default function CustomerPackagesPage() {
  return (
    <DashboardPagePlaceholder
      role="customer"
      title="Browse Packages"
      description="Discover catering packages that fit your guest count, budget, and occasion."
      icon={UtensilsCrossed}
      plannedFeatures={[
        "Curated package listings",
        "Category and price filters",
        "Package details preview",
        "Save favorite packages",
      ]}
    />
  );
}
