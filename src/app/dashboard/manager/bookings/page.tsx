import type { Metadata } from "next";
import { ManagerBookings } from "@/components/dashboard/ManagerBookings";

export const metadata: Metadata = {
  title: "Bookings",
};

export const instant = false;

export default function ManagerBookingsPage() {
  return <ManagerBookings />;
}
