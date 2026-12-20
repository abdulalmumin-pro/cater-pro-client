import type { Metadata } from "next";
import { ManagerProfile } from "@/components/dashboard/ManagerProfile";

export const metadata: Metadata = {
  title: "Business Profile",
};

export const instant = false;

export default function ManagerProfilePage() {
  return <ManagerProfile />;
}
