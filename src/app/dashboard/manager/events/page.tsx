import type { Metadata } from "next";
import { ManagerEvents } from "@/components/dashboard/ManagerEvents";

export const metadata: Metadata = {
  title: "Events",
};

export const instant = false;

export default function ManagerEventsPage() {
  return <ManagerEvents />;
}
