import type { Metadata } from "next";
import { AdminManagers } from "@/components/dashboard/AdminManagers";

export const metadata: Metadata = {
  title: "Managers",
};

export const instant = false;

export default function AdminManagersPage() {
  return <AdminManagers />;
}
