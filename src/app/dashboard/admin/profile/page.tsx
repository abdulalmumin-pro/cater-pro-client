import type { Metadata } from "next";
import { AccountProfileForm } from "@/components/dashboard/AccountProfileForm";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";

export const metadata: Metadata = {
  title: "Profile",
};

export const instant = false;

export default function AdminProfilePage() {
  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Profile"
        description="Update the personal details attached to your CaterPro admin account."
      />
      <AccountProfileForm />
    </div>
  );
}
