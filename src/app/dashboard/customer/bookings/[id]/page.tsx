import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Booking Details",
};

// The shared dashboard shell reads the pathname; opt dynamic params out of
// instant-navigation validation until this route has a Suspense boundary.
export const instant = false;

export default function CustomerBookingDetailsPage() {
  return (
    <DashboardPagePlaceholder
      role="customer"
      title="Booking Details"
      description="Review a single booking's event details, menu selections, payment status, and manager contact."
      icon={ClipboardList}
      backLink={{
        label: "Back to my bookings",
        href: "/dashboard/customer/bookings",
      }}
      plannedFeatures={[
        "Event date, venue, and guest summary",
        "Selected package and menu items",
        "Payment status and price breakdown",
        "Catering manager contact card",
      ]}
    />
  );
}
