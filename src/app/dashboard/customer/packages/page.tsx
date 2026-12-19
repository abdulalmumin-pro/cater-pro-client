import type { Metadata } from "next";
import { CustomerPackages } from "@/components/dashboard/DashboardPackageCatalog";

export const metadata: Metadata = {
  title: "Browse Packages",
};

export const instant = false;

export default function CustomerPackagesPage() {
  return <CustomerPackages />;
}
