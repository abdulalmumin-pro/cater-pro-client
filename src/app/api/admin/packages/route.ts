import { NextResponse } from "next/server";
import {
  getAdminDbs,
  jsonError,
  listAdminPackages,
  listCategories,
  requireAdmin,
} from "@/lib/admin-server";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  try {
    const { appDb, authDb } = await getAdminDbs();
    const [packages, categories] = await Promise.all([
      listAdminPackages(appDb, authDb),
      listCategories(appDb),
    ]);

    return NextResponse.json({
      success: true,
      data: packages,
      categories,
    });
  } catch (error) {
    console.error("Failed to load admin packages:", error);
    return jsonError("We couldn't load packages. Please try again.", 500);
  }
}
