import type { Metadata } from "next";
import { AdminTransactions } from "@/components/dashboard/AdminTransactions";

export const metadata: Metadata = {
  title: "Transactions",
};

export const instant = false;

export default function AdminTransactionsPage() {
  return <AdminTransactions />;
}
