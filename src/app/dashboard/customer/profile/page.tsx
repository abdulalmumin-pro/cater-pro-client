import type { Metadata } from "next";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { CustomerProfile } from "@/components/dashboard/CustomerProfile";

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
        description="Review the account details and booking activity tied to your CaterPro customer workspace."
      />
      <CustomerProfile />
    </div>
  );
}
