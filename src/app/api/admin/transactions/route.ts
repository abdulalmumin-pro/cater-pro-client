import { NextResponse } from "next/server";
import {
  getAdminDbs,
  jsonError,
  listAdminTransactions,
  requireAdmin,
} from "@/lib/admin-server";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  try {
    const { appDb, authDb } = await getAdminDbs();
    const transactions = await listAdminTransactions(appDb, authDb);
    return NextResponse.json({ success: true, data: transactions });
  } catch (error) {
    console.error("Failed to load admin transactions:", error);
    return jsonError("We couldn't load transactions. Please try again.", 500);
  }
}
