import type { Metadata } from "next";
import { DashboardRedirect } from "@/components/dashboard/DashboardRedirect";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return <DashboardRedirect />;
}
