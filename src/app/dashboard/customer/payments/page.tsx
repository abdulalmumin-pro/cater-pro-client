import type { Metadata } from "next";
import { CustomerPayments } from "@/components/dashboard/CustomerPayments";

export const metadata: Metadata = {
  title: "Payments",
};

export const instant = false;

export default function CustomerPaymentsPage() {
  return <CustomerPayments />;
}
