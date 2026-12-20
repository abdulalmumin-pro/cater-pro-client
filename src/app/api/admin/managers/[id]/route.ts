import { NextResponse } from "next/server";
import { z } from "zod";
import {
  asDocument,
  enrichBookings,
  getAdminDbs,
  idLookupFilter,
  jsonError,
  listAdminPackages,
  listManagers,
  MANAGERS_COLLECTION,
  requireAdmin,
  toObjectId,
  USERS_COLLECTION,
} from "@/lib/admin-server";

const updateManagerSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

async function resolveManager(
  appDb: Awaited<ReturnType<typeof getAdminDbs>>["appDb"],
  authDb: Awaited<ReturnType<typeof getAdminDbs>>["authDb"],
  id: string,
) {
  const managers = await listManagers(appDb, authDb);
  return (
    managers.find(
      (manager) =>
        manager.id === id ||
        manager.userId === id ||
        manager.profileId === id,
    ) ?? null
  );
}

async function findProfileRecord(
  appDb: Awaited<ReturnType<typeof getAdminDbs>>["appDb"],
  manager: {
    id: string;
    userId?: string;
    profileId?: string;
  },
) {
  const keys = [manager.profileId, manager.userId, manager.id].filter(
    (key): key is string => Boolean(key),
  );
  const conditions: Record<string, unknown>[] = [];
  for (const key of keys) {
    conditions.push({ _id: key }, { id: key }, { userId: key });
    const objectId = toObjectId(key);
    if (objectId) {
      conditions.push({ _id: objectId }, { userId: objectId });
    }
  }
  if (conditions.length === 0) return null;

  return appDb
    .collection(MANAGERS_COLLECTION)
    .findOne({ $or: conditions });
}

async function findAuthManagerRecord(
  authDb: Awaited<ReturnType<typeof getAdminDbs>>["authDb"],
  manager: { id: string; userId?: string },
) {
  const id = manager.userId || manager.id;
  const record = await authDb
    .collection(USERS_COLLECTION)
    .findOne(idLookupFilter(id));
  const doc = asDocument(record);
  if (!doc || doc.role !== "manager") return null;
  return doc;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;

  try {
    const { appDb, authDb } = await getAdminDbs();
    const manager = await resolveManager(appDb, authDb, id);

    if (!manager) {
      return jsonError("Manager not found.", 404);
    }

    const managerKeys = Array.from(
      new Set(
        [manager.id, manager.userId, manager.profileId].filter(
          (key): key is string => Boolean(key),
        ),
      ),
    );

    const [packages, bookingDocs] = await Promise.all([
      listAdminPackages(appDb, authDb, managerKeys),
      appDb
        .collection("bookings")
        .find({ managerId: { $in: managerKeys } })
        .sort({ createdAt: -1 })
        .limit(20)
        .toArray(),
    ]);
    const bookings = await enrichBookings(appDb, authDb, bookingDocs);

    return NextResponse.json({
      success: true,
      data: { manager, packages, bookings },
    });
  } catch (error) {
    console.error("Failed to load manager details:", error);
    return jsonError(
      "We couldn't load this manager's details. Please try again.",
      500,
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Invalid request body. Please try again.", 400);
  }

  const parsed = updateManagerSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? "Choose whether the manager is active.",
      400,
    );
  }

  try {
    const { appDb, authDb } = await getAdminDbs();
    const manager = await resolveManager(appDb, authDb, id);

    if (!manager) {
      return jsonError("Manager not found.", 404);
    }

    const [profile, authUser] = await Promise.all([
      findProfileRecord(appDb, manager),
      findAuthManagerRecord(authDb, manager),
    ]);

    if (!profile && !authUser) {
      return jsonError("Manager account could not be updated.", 404);
    }

    const now = new Date();
    const { isActive } = parsed.data;

    if (profile) {
      await appDb.collection(MANAGERS_COLLECTION).updateOne(
        { _id: profile._id },
        {
          $set: {
            isActive,
            updatedAt: now,
          },
        },
      );
    }

    if (authUser) {
      const authUserId = String(authUser._id);
      await authDb.collection(USERS_COLLECTION).updateOne(
        idLookupFilter(authUserId),
        {
          $set: {
            isActive,
            updatedAt: now,
          },
        },
      );
    }

    const updated = await resolveManager(appDb, authDb, manager.id);

    return NextResponse.json({
      success: true,
      message: isActive
        ? "Manager activated successfully."
        : "Manager deactivated successfully.",
      data: updated,
    });
  } catch (error) {
    console.error("Failed to update manager status:", error);
    return jsonError(
      "We couldn't update this manager's status. Please try again.",
      500,
    );
  }
}
