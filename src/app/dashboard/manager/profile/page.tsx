import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Profile",
};

export const instant = false;

export default function ManagerProfilePage() {
  return (
    <DashboardPagePlaceholder
      role="manager"
      title="Profile"
      description="Manage your business details, contact information, and account security."
      icon={UserRound}
      plannedFeatures={[
        "Business and contact details",
        "Manager bio and photo",
        "Security settings",
        "Payout preferences",
      ]}
    />
  );
}
