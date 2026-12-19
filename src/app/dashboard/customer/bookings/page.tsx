import type { Metadata } from "next";
import { CustomerBookings } from "@/components/dashboard/CustomerBookings";

export const metadata: Metadata = {
  title: "My Bookings",
};

export const instant = false;

export default function CustomerBookingsPage() {
  return <CustomerBookings />;
}
