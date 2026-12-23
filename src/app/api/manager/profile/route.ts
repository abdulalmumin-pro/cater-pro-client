import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  MongoClient,
  ObjectId,
  type Db,
  type Document,
  type Filter,
} from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";
import type { ManagerProfile } from "@/types";

const MANAGERS_COLLECTION = "managers";

interface ManagerSession {
  userId: string;
  name: string;
  email: string;
  phone: string;
  image: string;
}

interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  phone?: string | null;
  role?: string | null;
  isActive?: boolean | null;
}

type ProfileMongoGlobal = typeof globalThis & {
  __caterproManagerProfileMongo?: Promise<MongoClient>;
};

function jsonError(
  message: string,
  status: number,
  errors?: Record<string, string>,
) {
  return NextResponse.json(
    { success: false, message, ...(errors ? { errors } : {}) },
    { status },
  );
}

async function getMongoClient(): Promise<MongoClient> {
  const globalStore = globalThis as ProfileMongoGlobal;

  if (!globalStore.__caterproManagerProfileMongo) {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
      throw new Error("MONGODB_URI is not configured.");
    }

    const client = new MongoClient(uri);
    globalStore.__caterproManagerProfileMongo = client
      .connect()
      .catch((error: unknown) => {
        globalStore.__caterproManagerProfileMongo = undefined;
        throw error;
      });
  }

  return globalStore.__caterproManagerProfileMongo;
}

async function getAppDb(): Promise<Db> {
  const client = await getMongoClient();
  const appDbName = process.env.MONGODB_APP_DB?.trim();
  return client.db(appDbName || undefined);
}

async function getAuthDb(): Promise<Db> {
  const client = await getMongoClient();
  const authDbName = process.env.MONGODB_DB?.trim();
  return client.db(authDbName || undefined);
}

async function getManagerSession(): Promise<
  | { ok: true; session: ManagerSession }
  | { ok: false; response: NextResponse }
> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  const user = session?.user as SessionUser | undefined;

  if (!user?.id) {
    return {
      ok: false,
      response: jsonError(
        "You must be signed in to manage your business profile.",
        401,
      ),
    };
  }

  if (user.isActive === false) {
    return {
      ok: false,
      response: jsonError(
        "Your manager account is inactive. Contact an admin for access.",
        403,
      ),
    };
  }

  if (user.role !== "manager") {
    return {
      ok: false,
      response: jsonError(
        "Only managers can access the business profile.",
        403,
      ),
    };
  }

  return {
    ok: true,
    session: {
      userId: user.id,
      name: user.name?.trim() ?? "",
      email: user.email?.trim() ?? "",
      phone: user.phone?.trim() ?? "",
      image: user.image?.trim() ?? "",
    },
  };
}

function readString(record: Document | null, key: string): string {
  const value = record?.[key];
  return typeof value === "string" ? value.trim() : "";
}

function serializeProfile(
  record: Document | null,
  session: ManagerSession,
): ManagerProfile {
  return {
    ...(record?._id !== undefined ? { _id: String(record._id) } : {}),
    id: readString(record, "id") || session.userId,
    name: readString(record, "name") || session.name,
    email: readString(record, "email") || session.email,
    phone: readString(record, "phone") || session.phone,
    image:
      readString(record, "image") ||
      readString(record, "avatar") ||
      session.image,
    businessName: readString(record, "businessName"),
    businessDescription: readString(record, "businessDescription"),
    address: readString(record, "address"),
    city: readString(record, "city"),
    area: readString(record, "area"),
    website: readString(record, "website"),
    businessImage: readString(record, "businessImage"),
    role: "manager",
  };
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const profileUpdateSchema = z
  .object({
    businessName: z
      .string()
      .trim()
      .min(1, "Business name is required")
      .max(120, "Business name must be at most 120 characters"),
    name: z
      .string()
      .trim()
      .max(100, "Contact name must be at most 100 characters"),
    phone: z
      .string()
      .trim()
      .max(30, "Phone number must be at most 30 characters")
      .refine(
        (value) => !value || /^[+]?[\d\s().-]{6,24}$/.test(value),
        "Enter a valid phone number",
      ),
    image: z
      .string()
      .trim()
      .max(2048, "Image URL must be at most 2048 characters")
      .refine(
        (value) => !value || isValidHttpUrl(value),
        "Enter a valid http(s) image URL",
      ),
    businessImage: z
      .string()
      .trim()
      .max(2048, "Business image URL must be at most 2048 characters")
      .refine(
        (value) => !value || isValidHttpUrl(value),
        "Enter a valid http(s) image URL",
      ),
    businessDescription: z
      .string()
      .trim()
      .max(1200, "Business description must be at most 1200 characters"),
    address: z
      .string()
      .trim()
      .max(240, "Address must be at most 240 characters"),
    city: z.string().trim().max(80, "City must be at most 80 characters"),
    area: z.string().trim().max(80, "Area must be at most 80 characters"),
    website: z
      .string()
      .trim()
      .max(240, "Website URL must be at most 240 characters")
      .refine(
        (value) => !value || isValidHttpUrl(value),
        "Enter a valid http(s) website URL",
      ),
  })
  .partial();

async function findManagerRecord(
  db: Db,
  userId: string,
): Promise<Document | null> {
  const conditions: Document[] = [{ userId }, { _id: userId }, { id: userId }];
  if (ObjectId.isValid(userId)) {
    const objectId = new ObjectId(userId);
    conditions.push({ _id: objectId }, { userId: objectId });
  }

  const query = { $or: conditions } as unknown as Filter<Document>;

  return db.collection(MANAGERS_COLLECTION).findOne(query);
}

export async function GET() {
  const authResult = await getManagerSession();
  if (!authResult.ok) return authResult.response;

  try {
    const db = await getAppDb();
    const record = await findManagerRecord(db, authResult.session.userId);

    return NextResponse.json({
      success: true,
      data: serializeProfile(record, authResult.session),
    });
  } catch (error) {
    console.error("Failed to load manager profile:", error);
    return jsonError(
      "We couldn't load your business profile. Please try again.",
      500,
    );
  }
}

export async function PATCH(request: Request) {
  const authResult = await getManagerSession();
  if (!authResult.ok) return authResult.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Invalid request body. Please try again.", 400);
  }

  const parsed = profileUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }

    return jsonError(
      parsed.error.issues[0]?.message ??
        "Please check your business details and try again.",
      400,
      fieldErrors,
    );
  }

  const updates = parsed.data;
  if (Object.keys(updates).length === 0) {
    return jsonError("No profile fields were provided to update.", 400);
  }

  try {
    const [db, authDb] = await Promise.all([getAppDb(), getAuthDb()]);
    const collection = db.collection(MANAGERS_COLLECTION);
    const { session } = authResult;
    const now = new Date();
    const existing = await findManagerRecord(db, session.userId);

    const baseUpdates: Record<string, unknown> = {};
    if (updates.name !== undefined) baseUpdates.name = updates.name;
    if (updates.phone !== undefined) baseUpdates.phone = updates.phone;
    if (updates.image !== undefined) baseUpdates.image = updates.image;

    if (Object.keys(baseUpdates).length > 0) {
      const userConditions: Document[] = [
        { _id: session.userId },
        { id: session.userId },
      ];
      if (ObjectId.isValid(session.userId)) {
        userConditions.push({ _id: new ObjectId(session.userId) });
      }

      await authDb.collection("user").updateOne(
        { $or: userConditions } as Filter<Document>,
        { $set: { ...baseUpdates, updatedAt: now } },
      );
    }

    if (existing) {
      await collection.updateOne(
        { _id: existing._id },
        {
          $set: {
            ...updates,
            userId: session.userId,
            role: "manager",
            updatedAt: now,
          },
        },
      );
    } else {
      await collection.updateOne(
        { userId: session.userId },
        {
          $set: {
            ...updates,
            userId: session.userId,
            role: "manager",
            updatedAt: now,
          },
          $setOnInsert: {
            email: session.email,
            createdAt: now,
          },
        },
        { upsert: true },
      );
    }

    const savedRecord = await findManagerRecord(db, session.userId);

    return NextResponse.json({
      success: true,
      message: "Business profile updated successfully.",
      data: serializeProfile(savedRecord, session),
    });
  } catch (error) {
    console.error("Failed to update manager profile:", error);
    return jsonError(
      "We couldn't save your business profile. Please try again.",
      500,
    );
  }
}
