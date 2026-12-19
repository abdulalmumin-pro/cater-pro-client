import type { Metadata } from "next";
import { ManagerPackageEditor } from "@/components/dashboard/ManagerPackageEditor";

export const metadata: Metadata = {
  title: "Edit Package",
};

export const instant = false;

export default async function ManagerEditPackagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <ManagerPackageEditor packageId={id} />;
}
