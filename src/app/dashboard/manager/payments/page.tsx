import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";

export const metadata: Metadata = {
  title: "Payments",
};

export const instant = false;

export default function ManagerPaymentsPage() {
  return (
    <DashboardPagePlaceholder
      role="manager"
      title="Payments"
      description="Monitor booking payments, pending balances, and completed payouts."
      icon={Wallet}
      plannedFeatures={[
        "Payment overview summary",
        "Pending and settled balances",
        "Payout history",
        "Transaction references",
      ]}
    />
  );
}
