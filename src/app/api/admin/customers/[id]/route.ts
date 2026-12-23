import { NextResponse } from "next/server";
import { z } from "zod";
import {
  asDocument,
  getAdminDbs,
  idLookupFilter,
  jsonError,
  MANAGERS_COLLECTION,
  requireAdmin,
  stringifyId,
  USERS_COLLECTION,
} from "@/lib/admin-server";

const updateCustomerSchema = z.object({
  role: z.enum(["customer", "manager", "admin"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;

  if (id === authResult.user.id) {
    return jsonError(
      "You cannot change the role of your own admin account.",
      400,
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Invalid request body. Please try again.", 400);
  }

  const parsed = updateCustomerSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? "Choose a valid role.",
      400,
    );
  }

  try {
    const { appDb, authDb } = await getAdminDbs();
    const userRecord = await authDb
      .collection(USERS_COLLECTION)
      .findOne(idLookupFilter(id));
    const user = asDocument(userRecord);

    if (!user) {
      return jsonError("Customer account not found.", 404);
    }

    const userId = stringifyId(user._id);
    const actorRecord = await authDb
      .collection(USERS_COLLECTION)
      .findOne(idLookupFilter(authResult.user.id));
    const actorCanonicalId =
      stringifyId(actorRecord?._id) || authResult.user.id;

    if (
      userId === authResult.user.id ||
      userId === actorCanonicalId ||
      userId === stringifyId(user.id)
    ) {
      return jsonError(
        "You cannot change the role of your own admin account.",
        400,
      );
    }

    const now = new Date();
    const role = parsed.data.role;

    await authDb.collection(USERS_COLLECTION).updateOne(
      idLookupFilter(userId),
      {
        $set: {
          role,
          updatedAt: now,
        },
      },
    );
    const managers = appDb.collection(MANAGERS_COLLECTION);
    const existingProfile = await managers.findOne({
      $or: [{ userId }, { id: userId }],
    });

    if (role === "manager") {
      if (existingProfile) {
        await managers.updateOne(
          { _id: existingProfile._id },
          {
            $set: {
              role: "manager",
              isActive: true,
              updatedAt: now,
            },
          },
        );
      } else {
        await managers.insertOne({
          userId,
          id: userId,
          name:
            typeof user.name === "string" && user.name.trim()
              ? user.name.trim()
              : "Manager",
          email:
            typeof user.email === "string" ? user.email.trim().toLowerCase() : "",
          phone: typeof user.phone === "string" ? user.phone.trim() : "",
          image: typeof user.image === "string" ? user.image.trim() : "",
          businessName: "",
          businessDescription: "",
          address: "",
          city: "",
          area: "",
          website: "",
          role: "manager",
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });
      }
    } else if (existingProfile) {
      await managers.updateOne(
        { _id: existingProfile._id },
        {
          $set: {
            isActive: false,
            updatedAt: now,
          },
        },
      );
    }

    return NextResponse.json({
      success: true,
      message: `Role updated to ${role}.`,
      data: {
        id: userId,
        role,
      },
    });
  } catch (error) {
    console.error("Failed to update customer role:", error);
    return jsonError(
      "We couldn't update this customer's role. Please try again.",
      500,
    );
  }
}
