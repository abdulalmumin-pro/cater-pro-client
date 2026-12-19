import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Customer Dashboard",
};

// The role guard intentionally withholds dashboard content until the session
// and role are verified, so this page opts out of instant validation.
export const instant = false;

export default function CustomerOverviewPage() {
  return (
    <DashboardPagePlaceholder
      role="customer"
      title="Overview"
      description="A quick snapshot of your upcoming events, recent bookings, and favorite catering packages."
      icon={LayoutDashboard}
      plannedFeatures={[
        "Upcoming event summary",
        "Recent booking status",
        "Recommended packages",
        "Quick rebooking actions",
      ]}
    />
  );
}
