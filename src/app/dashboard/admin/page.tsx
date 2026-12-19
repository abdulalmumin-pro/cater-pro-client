import type { Metadata } from "next";
import { AdminOverview } from "@/components/dashboard/AdminOverview";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export const instant = false;

export default function AdminOverviewPage() {
  return <AdminOverview />;
}
