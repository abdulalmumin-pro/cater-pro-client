import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "All Bookings",
};

export const instant = false;

export default function AdminBookingsPage() {
  return (
    <DashboardPagePlaceholder
      role="admin"
      title="Bookings"
      description="Oversee all catering bookings across customers and managers on the platform."
      icon={CalendarCheck}
      plannedFeatures={[
        "Global booking table",
        "Status and date filters",
        "Booking detail panel",
        "Dispute and cancellation actions",
      ]}
    />
  );
}
