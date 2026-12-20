import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  getAdminDbs,
  jsonError,
  listManagers,
  MANAGERS_COLLECTION,
  requireAdmin,
  USERS_COLLECTION,
  idLookupFilter,
} from "@/lib/admin-server";

const createManagerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password must be at most 128 characters"),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number must be at most 30 characters")
    .optional()
    .default(""),
  businessName: z
    .string()
    .trim()
    .max(120, "Business name must be at most 120 characters")
    .optional()
    .default(""),
  businessDescription: z
    .string()
    .trim()
    .max(1200, "Business description must be at most 1200 characters")
    .optional()
    .default(""),
  address: z
    .string()
    .trim()
    .max(240, "Address must be at most 240 characters")
    .optional()
    .default(""),
  city: z
    .string()
    .trim()
    .max(80, "City must be at most 80 characters")
    .optional()
    .default(""),
});

function fieldErrors(issues: z.ZodIssue[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  try {
    const { appDb, authDb } = await getAdminDbs();
    const managers = await listManagers(appDb, authDb);
    return NextResponse.json({ success: true, data: managers });
  } catch (error) {
    console.error("Failed to load managers:", error);
    return jsonError("We couldn't load managers. Please try again.", 500);
  }
}

export async function POST(request: Request) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Invalid request body. Please try again.", 400);
  }

  const parsed = createManagerSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? "Please check the manager details.",
      400,
      fieldErrors(parsed.error.issues),
    );
  }

  const input = parsed.data;
  const email = input.email.toLowerCase();

  try {
    const { appDb, authDb } = await getAdminDbs();
    const users = authDb.collection(USERS_COLLECTION);
    const existingUser = await users.findOne({
      $or: [{ email }, { email: input.email }],
    });

    if (existingUser) {
      return jsonError(
        "An account with this email already exists. Change an existing customer's role from the Customers page to authorize them as a manager.",
        409,
      );
    }

    let createdUserId: string | null = null;
    let insertedProfileId: unknown = null;

    try {
      const signUpResult = await auth.api.signUpEmail({
        body: {
          name: input.name,
          email,
          password: input.password,
        },
      });
      const createdUser = signUpResult.user as { id?: string } | undefined;
      if (!createdUser?.id) {
        throw new Error("Better Auth did not return a created user id.");
      }
      createdUserId = createdUser.id;

      const now = new Date();
      await users.updateOne(
        idLookupFilter(createdUserId),
        {
          $set: {
            role: "manager",
            isActive: true,
            ...(input.phone ? { phone: input.phone } : {}),
            updatedAt: now,
          },
        },
      );

      const profileResult = await appDb
        .collection(MANAGERS_COLLECTION)
        .insertOne({
          userId: createdUserId,
          id: createdUserId,
          name: input.name,
          email,
          phone: input.phone,
          image: "",
          businessName: input.businessName,
          businessDescription: input.businessDescription,
          address: input.address,
          city: input.city,
          area: "",
          website: "",
          role: "manager",
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });
      insertedProfileId = profileResult.insertedId;

      const managers = await listManagers(appDb, authDb);
      const createdManager =
        managers.find((manager) => manager.id === createdUserId) ?? null;

      return NextResponse.json(
        {
          success: true,
          message: "Manager account created and authorized.",
          data: createdManager,
        },
        { status: 201 },
      );
    } catch (error) {
      if (insertedProfileId !== null) {
        await appDb
          .collection(MANAGERS_COLLECTION)
          .deleteOne({ _id: insertedProfileId })
          .catch(() => undefined);
      }
      if (createdUserId) {
        await Promise.all([
          authDb
            .collection(USERS_COLLECTION)
            .deleteOne(idLookupFilter(createdUserId))
            .catch(() => undefined),
          authDb
            .collection("account")
            .deleteMany({ userId: createdUserId })
            .catch(() => undefined),
          authDb
            .collection("session")
            .deleteMany({ userId: createdUserId })
            .catch(() => undefined),
        ]);
      }

      const message =
        error instanceof Error ? error.message : "Unable to create manager.";
      if (
        /already exists|duplicate/i.test(message) ||
        (typeof error === "object" &&
          error !== null &&
          "status" in error &&
          (error as { status?: string }).status === "UNPROCESSABLE_ENTITY")
      ) {
        return jsonError(
          "An account with this email already exists.",
          409,
        );
      }

      console.error("Failed to create manager:", error);
      return jsonError(
        "We couldn't create the manager account. Please try again.",
        500,
      );
    }
  } catch (error) {
    console.error("Failed to initialize manager creation:", error);
    return jsonError(
      "We couldn't create the manager account. Please try again.",
      500,
    );
  }
}
