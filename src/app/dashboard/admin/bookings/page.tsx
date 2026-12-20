import type { Metadata } from "next";
import { AdminBookings } from "@/components/dashboard/AdminBookings";

export const metadata: Metadata = {
  title: "All Bookings",
};

export const instant = false;

export default function AdminBookingsPage() {
  return <AdminBookings />;
}
