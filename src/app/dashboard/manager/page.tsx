import type { Metadata } from "next";
import { ManagerOverview } from "@/components/dashboard/ManagerOverview";

export const metadata: Metadata = {
  title: "Manager Dashboard",
};

export const instant = false;

export default function ManagerOverviewPage() {
  return <ManagerOverview />;
}
