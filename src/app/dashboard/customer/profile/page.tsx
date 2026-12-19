import type { Metadata } from "next";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { ProfileView } from "@/components/dashboard/ProfileView";

export const metadata: Metadata = {
  title: "Profile",
};

export const instant = false;

export default function CustomerProfilePage() {
  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="customer"
        title="Profile"
        description="Review the account details tied to your CaterPro customer workspace."
      />
      <ProfileView role="customer" />
    </div>
  );
}
