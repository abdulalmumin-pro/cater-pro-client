import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";
import { AdminPendingSection } from "@/components/dashboard/AdminPendingSection";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";

export const metadata: Metadata = {
  title: "All Bookings",
};

export const instant = false;

export default function AdminBookingsPage() {
  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="All Bookings"
        description="Monitor booking activity across every catering manager on the platform."
      />
      <AdminPendingSection
        title="Platform bookings"
        description="View and audit every booking request, status transition, and event across all managers from one place."
        icon={CalendarCheck}
        endpointHint="GET /api/admin/bookings (admin role required)"
        plannedFeatures={[
          "Search and filter bookings by status, manager, or event date",
          "Open any booking to inspect event details and package snapshot",
          "Monitor pending requests waiting on managers across the platform",
          "Review cancelled, rejected, and completed bookings",
        ]}
      />
    </div>
  );
}
