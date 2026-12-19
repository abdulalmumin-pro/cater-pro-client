import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Categories",
};

export const instant = false;

export default function AdminCategoriesPage() {
  return (
    <DashboardPagePlaceholder
      role="admin"
      title="Categories"
      description="Organize catering categories so customers can browse packages with ease."
      icon={Tags}
      plannedFeatures={[
        "Category list with package counts",
        "Create and rename categories",
        "Reorder categories",
        "Delete unused categories",
      ]}
    />
  );
}
