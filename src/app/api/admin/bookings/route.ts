import { NextResponse } from "next/server";
import {
  getAdminDbs,
  jsonError,
  listAdminBookings,
  requireAdmin,
} from "@/lib/admin-server";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  try {
    const { appDb, authDb } = await getAdminDbs();
    const bookings = await listAdminBookings(appDb, authDb);
    return NextResponse.json({ success: true, data: bookings });
  } catch (error) {
    console.error("Failed to load admin bookings:", error);
    return jsonError("We couldn't load bookings. Please try again.", 500);
  }
}
