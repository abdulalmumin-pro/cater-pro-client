import type { Metadata } from "next";
import { ManagerPayments } from "@/components/dashboard/ManagerPayments";

export const metadata: Metadata = {
  title: "Payments",
};

export const instant = false;

export default function ManagerPaymentsPage() {
  return <ManagerPayments />;
}
