import type { Metadata } from "next";
import { SquarePen } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Edit Package",
};

// The shared dashboard shell reads the pathname; opt dynamic params out of
// instant-navigation validation until this route has a Suspense boundary.
export const instant = false;

export default function ManagerEditPackagePage() {
  return (
    <DashboardPagePlaceholder
      role="manager"
      title="Edit Package"
      description="Update an existing package's details, pricing, menu, and availability."
      icon={SquarePen}
      backLink={{
        label: "Back to packages",
        href: "/dashboard/manager/packages",
      }}
      plannedFeatures={[
        "Prefilled package details",
        "Editable pricing and guest limits",
        "Menu item management",
        "Save changes and publish controls",
      ]}
    />
  );
}
