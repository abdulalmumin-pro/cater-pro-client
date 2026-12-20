import type { Metadata } from "next";
import { AdminCustomers } from "@/components/dashboard/AdminCustomers";

export const metadata: Metadata = {
  title: "Customers",
};

export const instant = false;

export default function AdminCustomersPage() {
  return <AdminCustomers />;
}
