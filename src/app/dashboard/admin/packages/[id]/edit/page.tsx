import type { Metadata } from "next";
import { AdminPackageEditor } from "@/components/dashboard/AdminPackageEditor";

export const metadata: Metadata = {
  title: "Edit Package",
};

export const instant = false;

export default async function AdminEditPackagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <AdminPackageEditor packageId={id} />;
}
