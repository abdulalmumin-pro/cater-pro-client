import type { Metadata } from "next";
import { CustomerBookingDetails } from "@/components/dashboard/CustomerBookingDetails";

export const metadata: Metadata = {
  title: "Booking Details",
};

export const instant = false;

export default async function CustomerBookingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <CustomerBookingDetails bookingId={id} />;
}
