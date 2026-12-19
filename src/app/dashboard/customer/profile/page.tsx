import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Profile",
};

export const instant = false;

export default function CustomerProfilePage() {
  return (
    <DashboardPagePlaceholder
      role="customer"
      title="Profile"
      description="Manage your personal details, contact preferences, and account security."
      icon={UserRound}
      plannedFeatures={[
        "Personal information form",
        "Profile photo upload",
        "Password and security settings",
        "Notification preferences",
      ]}
    />
  );
}
