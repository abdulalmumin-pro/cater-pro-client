import type { Metadata } from "next";
import { ReceiptText } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Transactions",
};

export const instant = false;

export default function AdminTransactionsPage() {
  return (
    <DashboardPagePlaceholder
      role="admin"
      title="Transactions"
      description="Track payments, refunds, and payouts flowing through the CaterPro platform."
      icon={ReceiptText}
      plannedFeatures={[
        "Transaction ledger",
        "Payment status filters",
        "Refund tracking",
        "Exportable reports",
      ]}
    />
  );
}
