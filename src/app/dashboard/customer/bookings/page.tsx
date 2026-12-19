import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "My Bookings",
};

export const instant = false;

export default function CustomerBookingsPage() {
  return (
    <DashboardPagePlaceholder
      role="customer"
      title="My Bookings"
      description="Track every catering request, review booking details, and stay up to date on confirmation status."
      icon={CalendarCheck}
      plannedFeatures={[
        "Search and filter bookings",
        "Booking status timeline",
        "Open full booking details",
        "Cancel or rebook an event",
      ]}
    />
  );
}
