import type { Metadata } from "next";
import { CustomerOverview } from "@/components/dashboard/CustomerOverview";

export const metadata: Metadata = {
  title: "Customer Dashboard",
};

// The role guard intentionally withholds dashboard content until the session
// and role are verified, so this page opts out of instant validation.
export const instant = false;

export default function CustomerOverviewPage() {
  return <CustomerOverview />;
}
