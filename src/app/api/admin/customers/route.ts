import { NextResponse } from "next/server";
import {
  getAdminDbs,
  jsonError,
  listAdminCustomers,
  requireAdmin,
} from "@/lib/admin-server";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  try {
    const { appDb, authDb } = await getAdminDbs();
    const customers = await listAdminCustomers(appDb, authDb);
    return NextResponse.json({ success: true, data: customers });
  } catch (error) {
    console.error("Failed to load customers:", error);
    return jsonError("We couldn't load customers. Please try again.", 500);
  }
}
