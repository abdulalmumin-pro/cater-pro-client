import type { Metadata } from "next";
import { AdminPackages } from "@/components/dashboard/DashboardPackageCatalog";

export const metadata: Metadata = {
  title: "All Packages",
};

export const instant = false;

export default function AdminPackagesPage() {
  return <AdminPackages />;
}
