import type { Metadata } from "next";
import { AdminCategories } from "@/components/dashboard/AdminCategories";

export const metadata: Metadata = {
  title: "Categories",
};

export const instant = false;

export default function AdminCategoriesPage() {
  return <AdminCategories />;
}
