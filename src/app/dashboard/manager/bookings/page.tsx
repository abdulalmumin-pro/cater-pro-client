import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Bookings",
};

export const instant = false;

export default function ManagerBookingsPage() {
  return (
    <DashboardPagePlaceholder
      role="manager"
      title="Bookings"
      description="Review incoming booking requests and manage confirmed events for your kitchen."
      icon={CalendarCheck}
      plannedFeatures={[
        "Incoming request queue",
        "Accept or decline actions",
        "Event schedule view",
        "Customer contact details",
      ]}
    />
  );
}
