import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Manager Dashboard",
};

export const instant = false;

export default function ManagerOverviewPage() {
  return (
    <DashboardPagePlaceholder
      role="manager"
      title="Overview"
      description="Monitor booking requests, package performance, and upcoming events at a glance."
      icon={LayoutDashboard}
      plannedFeatures={[
        "Booking request queue",
        "Upcoming events snapshot",
        "Package performance summary",
        "Recent payment activity",
      ]}
    />
  );
}
