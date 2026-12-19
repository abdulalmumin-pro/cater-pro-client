import type { Metadata } from "next";
import { ManagerPackages } from "@/components/dashboard/ManagerPackages";

export const metadata: Metadata = {
  title: "My Packages",
};

export const instant = false;

export default function ManagerPackagesPage() {
  return <ManagerPackages />;
}
