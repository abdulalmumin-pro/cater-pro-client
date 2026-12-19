import type { Metadata } from "next";
import { ReceiptText } from "lucide-react";
import { AdminPendingSection } from "@/components/dashboard/AdminPendingSection";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";

export const metadata: Metadata = {
  title: "Transactions",
};

export const instant = false;

export default function AdminTransactionsPage() {
  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="admin"
        title="Transactions"
        description="Track payments and refunds across all bookings on CaterPro."
      />
      <AdminPendingSection
        title="Transaction ledger"
        description="Review every booking payment and refund from a single platform-wide view once payment processing is connected on the server."
        icon={ReceiptText}
        endpointHint="GET /api/admin/transactions (after payment module is connected)"
        plannedFeatures={[
          "View every booking payment and refund",
          "Filter transactions by status, manager, or date range",
          "Reconcile paid totals with completed bookings",
          "Investigate failed or refunded payments",
        ]}
      />
    </div>
  );
}
