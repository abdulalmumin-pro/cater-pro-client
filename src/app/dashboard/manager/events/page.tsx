import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Events",
};

export const instant = false;

export default function ManagerEventsPage() {
  return (
    <DashboardPagePlaceholder
      role="manager"
      title="Events"
      description="Plan and track event logistics, dates, venues, and guest counts in one place."
      icon={CalendarDays}
      plannedFeatures={[
        "Calendar of upcoming events",
        "Venue and guest logistics",
        "Preparation checklist",
        "Event status updates",
      ]}
    />
  );
}
