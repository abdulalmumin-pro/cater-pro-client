import type { Metadata } from "next";
import { ManagerPackageEditor } from "@/components/dashboard/ManagerPackageEditor";

export const metadata: Metadata = {
  title: "Create Package",
};

export const instant = false;

export default function ManagerNewPackagePage() {
  return <ManagerPackageEditor />;
}
