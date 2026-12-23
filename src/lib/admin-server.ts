import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  MongoClient,
  ObjectId,
  type Db,
  type Document,
  type Filter,
} from "mongodb";
import { auth } from "@/lib/auth";
import {
  BOOKING_STATUSES,
  FOOD_CATEGORIES,
  PAYMENT_STATUSES,
  type BookingStatus,
  type Category,
  type FoodCategory,
  type ManagerProfile,
  type Package as CateringPackage,
  type PaymentStatus,
  type Role,
} from "@/types";
import type {
  AdminBooking,
  AdminCustomer,
  AdminManager,
  AdminPackage,
  AdminTransaction,
} from "@/types/admin";

export const USERS_COLLECTION = "user";
export const MANAGERS_COLLECTION = "managers";
export const PACKAGES_COLLECTION = "packages";
export const CATEGORIES_COLLECTION = "categories";
export const BOOKINGS_COLLECTION = "bookings";
export const PAYMENTS_COLLECTION = "payments";

export type AnyDocument = Document & Record<string, unknown>;

type AdminMongoGlobal = typeof globalThis & {
  __caterproAdminMongo?: Promise<MongoClient>;
};

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface ManagerLookupEntry {
  id: string;
  name?: string;
  businessName?: string;
  email?: string;
  phone?: string;
  image?: string;
  businessDescription?: string;
  address?: string;
  city?: string;
  area?: string;
  website?: string;
}

export interface UserLookupEntry {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  image?: string;
  role?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function jsonError(
  message: string,
  status: number,
  errors?: Record<string, string>,
) {
  return NextResponse.json(
    { success: false, message, ...(errors ? { errors } : {}) },
    { status },
  );
}

export async function getAdminDbs(): Promise<{
  client: MongoClient;
  appDb: Db;
  authDb: Db;
}> {
  const globalStore = globalThis as AdminMongoGlobal;

  if (!globalStore.__caterproAdminMongo) {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
      throw new Error("MONGODB_URI is not configured.");
    }

    const client = new MongoClient(uri);
    globalStore.__caterproAdminMongo = client
      .connect()
      .catch((error: unknown) => {
        globalStore.__caterproAdminMongo = undefined;
        throw error;
      });
  }

  const client = await globalStore.__caterproAdminMongo;
  const appDbName = process.env.MONGODB_APP_DB?.trim();
  const authDbName = process.env.MONGODB_DB?.trim() || "caterpro";

  return {
    client,
    appDb: client.db(appDbName || undefined),
    authDb: client.db(authDbName),
  };
}

export async function requireAdmin(): Promise<
  | { ok: true; user: AdminSessionUser }
  | { ok: false; response: NextResponse }
> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  const user = session?.user as
    | {
        id?: string;
        name?: string | null;
        email?: string | null;
        role?: string | null;
        isActive?: boolean | null;
      }
    | undefined;

  if (!user?.id) {
    return {
      ok: false,
      response: jsonError("You must be signed in as an admin.", 401),
    };
  }

  if (user.role !== "admin") {
    return {
      ok: false,
      response: jsonError(
        "Only administrators can access this resource.",
        403,
      ),
    };
  }

  if (user.isActive === false) {
    return {
      ok: false,
      response: jsonError("Your admin account is inactive.", 403),
    };
  }

  return {
    ok: true,
    user: {
      id: user.id,
      name: user.name?.trim() ?? "",
      email: user.email?.trim() ?? "",
      role: "admin",
    },
  };
}

export function isObjectId(value: string): boolean {
  return ObjectId.isValid(value);
}

export function toObjectId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

export function idLookupFilter(id: string): Filter<AnyDocument> {
  const conditions: Record<string, unknown>[] = [{ _id: id }];
  const objectId = toObjectId(id);
  if (objectId) conditions.push({ _id: objectId });
  return { $or: conditions } as Filter<AnyDocument>;
}

export function asDocument(value: unknown): AnyDocument | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as AnyDocument;
}

export function readString(
  record: Record<string, unknown> | null | undefined,
  key: string,
): string | undefined {
  const value = record?.[key];
  if (typeof value === "string" && value.trim()) return value.trim();
  return undefined;
}

export function readNumber(
  record: Record<string, unknown> | null | undefined,
  key: string,
): number | undefined {
  const value = record?.[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export function readBoolean(
  record: Record<string, unknown> | null | undefined,
  key: string,
): boolean | undefined {
  const value = record?.[key];
  return typeof value === "boolean" ? value : undefined;
}

export function stringifyId(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (value instanceof ObjectId) return value.toHexString();
  if (
    typeof value === "object" &&
    typeof (value as { toHexString?: unknown }).toHexString === "function"
  ) {
    return (value as { toHexString: () => string }).toHexString();
  }
  return String(value);
}

export function toIsoString(value: unknown): string | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    return value;
  }
  return undefined;
}

export function serializeCategory(value: unknown): Category | null {
  const record = asDocument(value);
  if (!record) return null;
  const name = readString(record, "name");
  if (!name) return null;

  return {
    _id: stringifyId(record._id),
    name,
    slug: readString(record, "slug") ?? name.toLowerCase().replace(/\s+/g, "-"),
    description: readString(record, "description") ?? "",
    ...(readString(record, "image")
      ? { image: readString(record, "image") }
      : {}),
    ...(toIsoString(record.createdAt)
      ? { createdAt: toIsoString(record.createdAt) }
      : {}),
    ...(toIsoString(record.updatedAt)
      ? { updatedAt: toIsoString(record.updatedAt) }
      : {}),
  };
}

function serializeMenuItem(value: unknown) {
  const record = asDocument(value);
  if (!record) return null;
  const name = readString(record, "name");
  if (!name) return null;
  const foodCategory = readString(record, "foodCategory");
  const normalizedFoodCategory: FoodCategory | string =
    FOOD_CATEGORIES.find(
      (item) => item.toLowerCase() === foodCategory?.toLowerCase(),
    ) ??
    foodCategory ??
    "Other";

  return {
    _id: stringifyId(record._id) || undefined,
    name,
    description: readString(record, "description") ?? "",
    foodCategory: normalizedFoodCategory,
    ...(readString(record, "image")
      ? { image: readString(record, "image") }
      : {}),
  };
}

export function serializePackage(value: unknown): CateringPackage | null {
  const record = asDocument(value);
  if (!record) return null;
  const name = readString(record, "name");
  if (!name) return null;

  const rawMenuItems = Array.isArray(record.menuItems)
    ? record.menuItems
    : [];
  const menuItems = rawMenuItems
    .map((item) => serializeMenuItem(item))
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    _id: stringifyId(record._id),
    managerId: stringifyId(record.managerId),
    name,
    description: readString(record, "description") ?? "",
    categoryId: stringifyId(record.categoryId ?? record.category),
    ...(readString(record, "image")
      ? { image: readString(record, "image") }
      : {}),
    pricePerPerson: readNumber(record, "pricePerPerson") ?? 0,
    minGuests: readNumber(record, "minGuests") ?? 1,
    additionalInfo: readString(record, "additionalInfo") ?? "",
    isActive: record.isActive !== false,
    isFeatured: record.isFeatured === true,
    ...(typeof record.isDeleted === "boolean"
      ? { isDeleted: record.isDeleted }
      : {}),
    menuItems,
    ...(toIsoString(record.createdAt)
      ? { createdAt: toIsoString(record.createdAt) }
      : {}),
    ...(toIsoString(record.updatedAt)
      ? { updatedAt: toIsoString(record.updatedAt) }
      : {}),
  };
}

function serializeBookingStatus(value: unknown): BookingStatus {
  const normalized = typeof value === "string" ? value.trim() : "";
  return (
    BOOKING_STATUSES.find(
      (status) => status.toLowerCase() === normalized.toLowerCase(),
    ) ?? "Pending"
  );
}

function serializePaymentStatus(value: unknown): PaymentStatus {
  const normalized = typeof value === "string" ? value.trim() : "";
  return (
    PAYMENT_STATUSES.find(
      (status) => status.toLowerCase() === normalized.toLowerCase(),
    ) ?? "Unpaid"
  );
}

export function serializeBooking(value: unknown): AdminBooking | null {
  const record = asDocument(value);
  if (!record) return null;

  const rawSnapshot = asDocument(record.packageSnapshot);
  let packageSnapshot: AdminBooking["packageSnapshot"];

  if (rawSnapshot) {
    const rawMenuItems = Array.isArray(rawSnapshot.menuItems)
      ? rawSnapshot.menuItems
      : [];
    const menuItems = rawMenuItems
      .map((item) => serializeMenuItem(item))
      .filter((item): item is NonNullable<typeof item> => item !== null);

    packageSnapshot = {
      packageId: stringifyId(rawSnapshot.packageId ?? rawSnapshot._id),
      managerId: stringifyId(rawSnapshot.managerId),
      name: readString(rawSnapshot, "name") ?? "Catering package",
      description: readString(rawSnapshot, "description") ?? "",
      ...(readString(rawSnapshot, "image")
        ? { image: readString(rawSnapshot, "image") }
        : {}),
      categoryId: stringifyId(rawSnapshot.categoryId),
      pricePerPerson: readNumber(rawSnapshot, "pricePerPerson") ?? 0,
      minGuests: readNumber(rawSnapshot, "minGuests") ?? 1,
      additionalInfo: readString(rawSnapshot, "additionalInfo") ?? "",
      menuItems,
    };
  }

  const rawPaymentHistory = Array.isArray(record.paymentHistory)
    ? record.paymentHistory
    : [];
  const paymentHistory = rawPaymentHistory
    .map((item) => {
      const payment = asDocument(item);
      if (!payment) return null;
      return {
        _id: stringifyId(payment._id),
        amount: readNumber(payment, "amount") ?? 0,
        method:
          readString(payment, "method") ??
          readString(payment, "paymentMethod") ??
          "Online payment",
        status: serializePaymentStatus(payment.status ?? "Paid"),
        ...(readString(payment, "transactionId")
          ? { transactionId: readString(payment, "transactionId") }
          : {}),
        ...(toIsoString(payment.paidAt ?? payment.createdAt)
          ? {
              paidAt: toIsoString(payment.paidAt ?? payment.createdAt),
              createdAt: toIsoString(payment.createdAt ?? payment.paidAt),
            }
          : {}),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    _id: stringifyId(record._id),
    customerId: stringifyId(record.customerId),
    managerId: stringifyId(record.managerId),
    ...(stringifyId(record.packageId)
      ? { packageId: stringifyId(record.packageId) }
      : {}),
    ...(packageSnapshot ? { packageSnapshot } : {}),
    eventType: readString(record, "eventType") ?? "Catering event",
    eventDate: toIsoString(record.eventDate) ?? "",
    location: readString(record, "location") ?? "",
    guestCount: readNumber(record, "guestCount") ?? 0,
    specialInstructions: readString(record, "specialInstructions") ?? "",
    totalAmount: readNumber(record, "totalAmount") ?? 0,
    status: serializeBookingStatus(record.status),
    paymentStatus: serializePaymentStatus(record.paymentStatus),
    ...(paymentHistory.length > 0 ? { paymentHistory } : {}),
    ...(toIsoString(record.createdAt)
      ? { createdAt: toIsoString(record.createdAt) }
      : {}),
    ...(toIsoString(record.updatedAt)
      ? { updatedAt: toIsoString(record.updatedAt) }
      : {}),
  };
}

export function serializeUserRecord(
  value: unknown,
): UserLookupEntry | null {
  const record = asDocument(value);
  if (!record) return null;
  const id = stringifyId(record._id ?? record.id);
  if (!id) return null;

  return {
    id,
    name: readString(record, "name"),
    email: readString(record, "email"),
    phone: readString(record, "phone"),
    image: readString(record, "image"),
    role: readString(record, "role") ?? "customer",
    isActive: record.isActive !== false,
    createdAt: toIsoString(record.createdAt),
    updatedAt: toIsoString(record.updatedAt),
  };
}

export async function getUserLookup(
  authDb: Db,
): Promise<Map<string, UserLookupEntry>> {
  const users = await authDb.collection(USERS_COLLECTION).find({}).toArray();
  const map = new Map<string, UserLookupEntry>();

  for (const raw of users) {
    const user = serializeUserRecord(raw);
    if (!user) continue;
    map.set(user.id, user);
    const record = asDocument(raw);
    if (record && record.id !== undefined) {
      map.set(stringifyId(record.id), user);
    }
  }

  return map;
}

export async function getManagerLookup(
  appDb: Db,
  authDb: Db,
): Promise<Map<string, ManagerLookupEntry>> {
  const [profiles, users] = await Promise.all([
    appDb.collection(MANAGERS_COLLECTION).find({}).toArray(),
    authDb.collection(USERS_COLLECTION).find({}).toArray(),
  ]);

  const map = new Map<string, ManagerLookupEntry>();

  for (const raw of users) {
    const user = serializeUserRecord(raw);
    if (!user) continue;
    const entry: ManagerLookupEntry = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      image: user.image,
    };
    map.set(user.id, entry);
  }

  for (const raw of profiles) {
    const record = asDocument(raw);
    if (!record) continue;
    const profileId = stringifyId(record._id);
    const keys = [
      profileId,
      readString(record, "id"),
      readString(record, "userId"),
    ].filter((key): key is string => Boolean(key));

    const existing = keys
      .map((key) => map.get(key))
      .find((entry): entry is ManagerLookupEntry => Boolean(entry));

    const merged: ManagerLookupEntry = {
      id: existing?.id ?? keys[0] ?? profileId,
      name: readString(record, "name") ?? existing?.name,
      businessName: readString(record, "businessName"),
      email: readString(record, "email") ?? existing?.email,
      phone: readString(record, "phone") ?? existing?.phone,
      image:
        readString(record, "image") ??
        readString(record, "avatar") ??
        existing?.image,
      businessDescription: readString(record, "businessDescription"),
      address: readString(record, "address"),
      city: readString(record, "city"),
      area: readString(record, "area"),
      website: readString(record, "website"),
    };

    for (const key of keys) {
      map.set(key, merged);
    }
  }

  return map;
}

function managerMatchesUser(
  profile: AnyDocument,
  userId: string,
  email?: string,
): boolean {
  const profileKeys = [
    stringifyId(profile._id),
    readString(profile, "id"),
    readString(profile, "userId"),
  ].filter((key): key is string => Boolean(key));

  if (profileKeys.includes(userId)) return true;
  if (!email) return false;

  const profileEmail = readString(profile, "email")?.toLowerCase();
  return Boolean(profileEmail && profileEmail === email.toLowerCase());
}

function buildManagerRecord(
  authUser: AnyDocument | null,
  profile: AnyDocument | null,
  packageStats: Map<string, { total: number; active: number }>,
  bookingStats: Map<string, { total: number; paidRevenue: number }>,
): AdminManager {
  const authId = authUser ? stringifyId(authUser._id) : undefined;
  const profileId = profile ? stringifyId(profile._id) : undefined;
  const userId =
    authId ||
    readString(profile, "userId") ||
    readString(profile, "id") ||
    undefined;
  const id =
    authId ||
    profileId ||
    userId ||
    readString(profile, "email") ||
    "unknown-manager";

  const keys = [authId, profileId, userId, readString(profile, "id")].filter(
    (key): key is string => Boolean(key),
  );

  const packages = keys
    .map((key) => packageStats.get(key))
    .find((stat): stat is { total: number; active: number } => Boolean(stat)) ?? {
    total: 0,
    active: 0,
  };
  const bookings = keys
    .map((key) => bookingStats.get(key))
    .find(
      (stat): stat is { total: number; paidRevenue: number } => Boolean(stat),
    ) ?? { total: 0, paidRevenue: 0 };

  const authActive = authUser ? authUser.isActive !== false : true;
  const profileActive = profile ? profile.isActive !== false : true;

  return {
    id,
    ...(userId ? { userId } : {}),
    ...(profileId ? { profileId } : {}),
    name:
      readString(profile, "name") ??
      readString(authUser, "name") ??
      "Unnamed manager",
    email:
      readString(profile, "email") ??
      readString(authUser, "email") ??
      "",
    ...(readString(profile, "phone") ?? readString(authUser, "phone")
      ? {
          phone:
            readString(profile, "phone") ?? readString(authUser, "phone"),
        }
      : {}),
    ...(readString(profile, "image") ??
    readString(profile, "avatar") ??
    readString(authUser, "image")
      ? {
          image:
            readString(profile, "image") ??
            readString(profile, "avatar") ??
            readString(authUser, "image"),
        }
      : {}),
    ...(readString(profile, "businessName")
      ? { businessName: readString(profile, "businessName") }
      : {}),
    ...(readString(profile, "businessDescription")
      ? { businessDescription: readString(profile, "businessDescription") }
      : {}),
    ...(readString(profile, "address")
      ? { address: readString(profile, "address") }
      : {}),
    ...(readString(profile, "city")
      ? { city: readString(profile, "city") }
      : {}),
    ...(readString(profile, "area")
      ? { area: readString(profile, "area") }
      : {}),
    ...(readString(profile, "website")
      ? { website: readString(profile, "website") }
      : {}),
    role: "manager",
    isActive: authActive && profileActive,
    accountLinked: Boolean(authUser),
    packageCount: packages.total,
    activePackageCount: packages.active,
    bookingCount: bookings.total,
    paidRevenue: bookings.paidRevenue,
    ...(toIsoString(profile?.createdAt) ?? toIsoString(authUser?.createdAt)
      ? {
          createdAt:
            toIsoString(profile?.createdAt) ?? toIsoString(authUser?.createdAt),
        }
      : {}),
    ...(toIsoString(profile?.updatedAt) ?? toIsoString(authUser?.updatedAt)
      ? {
          updatedAt:
            toIsoString(profile?.updatedAt) ?? toIsoString(authUser?.updatedAt),
        }
      : {}),
  };
}

export async function listManagers(
  appDb: Db,
  authDb: Db,
): Promise<AdminManager[]> {
  const [authUsers, profiles, packages, bookings] = await Promise.all([
    authDb.collection(USERS_COLLECTION).find({}).toArray(),
    appDb.collection(MANAGERS_COLLECTION).find({}).toArray(),
    appDb
      .collection(PACKAGES_COLLECTION)
      .find({ isDeleted: { $ne: true } })
      .project({ managerId: 1, isActive: 1 })
      .toArray(),
    appDb
      .collection(BOOKINGS_COLLECTION)
      .find({})
      .project({ managerId: 1, paymentStatus: 1, totalAmount: 1 })
      .toArray(),
  ]);

  const packageStats = new Map<string, { total: number; active: number }>();
  for (const raw of packages) {
    const record = asDocument(raw);
    if (!record) continue;
    const managerId = stringifyId(record.managerId);
    const current = packageStats.get(managerId) ?? { total: 0, active: 0 };
    current.total += 1;
    if (record.isActive !== false) current.active += 1;
    packageStats.set(managerId, current);
  }

  const bookingStats = new Map<
    string,
    { total: number; paidRevenue: number }
  >();
  for (const raw of bookings) {
    const record = asDocument(raw);
    if (!record) continue;
    const managerId = stringifyId(record.managerId);
    const current = bookingStats.get(managerId) ?? {
      total: 0,
      paidRevenue: 0,
    };
    current.total += 1;
    if (record.paymentStatus === "Paid") {
      current.paidRevenue += readNumber(record, "totalAmount") ?? 0;
    }
    bookingStats.set(managerId, current);
  }

  const userDocs = authUsers
    .map((raw) => asDocument(raw))
    .filter((doc): doc is AnyDocument => doc !== null);
  const managerUsers = userDocs.filter(
    (doc) => readString(doc, "role") === "manager",
  );
  const profileDocs = profiles
    .map((raw) => asDocument(raw))
    .filter((doc): doc is AnyDocument => doc !== null);

  const usedProfiles = new Set<string>();
  const includedAuthIds = new Set<string>();
  const records: AdminManager[] = [];

  for (const authUser of managerUsers) {
    const authId = stringifyId(authUser._id);
    const authEmail = readString(authUser, "email");
    const profile =
      profileDocs.find(
        (candidate) =>
          !usedProfiles.has(stringifyId(candidate._id)) &&
          managerMatchesUser(candidate, authId, authEmail),
      ) ?? null;
    if (profile) usedProfiles.add(stringifyId(profile._id));

    records.push(
      buildManagerRecord(authUser, profile, packageStats, bookingStats),
    );
    includedAuthIds.add(authId);
  }

  for (const profile of profileDocs) {
    const profileId = stringifyId(profile._id);
    if (usedProfiles.has(profileId)) continue;

    const profileEmail = readString(profile, "email")?.toLowerCase();
    const linkedUser =
      userDocs.find((candidate) => {
        const candidateId = stringifyId(candidate._id);
        if (
          managerMatchesUser(profile, candidateId, readString(candidate, "email"))
        ) {
          return true;
        }
        const candidateEmail = readString(candidate, "email")?.toLowerCase();
        return Boolean(
          profileEmail && candidateEmail && candidateEmail === profileEmail,
        );
      }) ?? null;

    if (linkedUser) {
      const linkedId = stringifyId(linkedUser._id);
      if (readString(linkedUser, "role") !== "manager") continue;
      if (includedAuthIds.has(linkedId)) continue;
    }

    records.push(
      buildManagerRecord(linkedUser, profile, packageStats, bookingStats),
    );
  }

  return records.sort(
    (a, b) =>
      (b.createdAt ? new Date(b.createdAt).getTime() : 0) -
        (a.createdAt ? new Date(a.createdAt).getTime() : 0) ||
      a.name.localeCompare(b.name),
  );
}

export async function enrichBookings(
  appDb: Db,
  authDb: Db,
  rawBookings: unknown[],
): Promise<AdminBooking[]> {
  const [userLookup, managerLookup] = await Promise.all([
    getUserLookup(authDb),
    getManagerLookup(appDb, authDb),
  ]);

  return rawBookings
    .map((raw) => {
      const booking = serializeBooking(raw);
      if (!booking) return null;

      const customer = userLookup.get(booking.customerId);
      const manager = managerLookup.get(booking.managerId);
      const packageName =
        booking.packageSnapshot?.name ??
        (() => {
          const record = asDocument(raw);
          const snapshot = asDocument(record?.packageSnapshot);
          return readString(snapshot, "name");
        })();

      return {
        ...booking,
        ...(customer?.name ? { customerName: customer.name } : {}),
        ...(customer?.email ? { customerEmail: customer.email } : {}),
        ...(manager?.name || manager?.businessName
          ? { managerName: manager.name ?? manager.businessName }
          : {}),
        ...(manager?.businessName
          ? { managerBusinessName: manager.businessName }
          : {}),
        ...(packageName ? { packageName } : {}),
      };
    })
    .filter((booking): booking is AdminBooking => booking !== null);
}

export async function listAdminBookings(
  appDb: Db,
  authDb: Db,
): Promise<AdminBooking[]> {
  const docs = await appDb
    .collection(BOOKINGS_COLLECTION)
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
  return enrichBookings(appDb, authDb, docs);
}

export async function listCategories(
  appDb: Db,
): Promise<Category[]> {
  const docs = await appDb
    .collection(CATEGORIES_COLLECTION)
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
  return docs
    .map((doc) => serializeCategory(doc))
    .filter((category): category is Category => category !== null);
}

async function enrichPackages(
  appDb: Db,
  authDb: Db,
  rawPackages: unknown[],
): Promise<AdminPackage[]> {
  const [categories, managerLookup, bookings] = await Promise.all([
    listCategories(appDb),
    getManagerLookup(appDb, authDb),
    appDb
      .collection(BOOKINGS_COLLECTION)
      .find({})
      .project({ packageId: 1, "packageSnapshot.packageId": 1 })
      .toArray(),
  ]);

  const categoryMap = new Map(categories.map((category) => [category._id, category]));
  const bookingCounts = new Map<string, number>();

  for (const raw of bookings) {
    const record = asDocument(raw);
    if (!record) continue;
    const snapshot = asDocument(record.packageSnapshot);
    const packageId =
      stringifyId(record.packageId) || stringifyId(snapshot?.packageId);
    if (!packageId) continue;
    bookingCounts.set(packageId, (bookingCounts.get(packageId) ?? 0) + 1);
  }

  return rawPackages
    .map((raw): AdminPackage | null => {
      const pkg = serializePackage(raw);
      if (!pkg) return null;

      const category = categoryMap.get(pkg.categoryId);
      const manager = managerLookup.get(pkg.managerId);
      const managerProfile: ManagerProfile | null = manager
        ? {
            _id: manager.id,
            id: manager.id,
            name: manager.name,
            email: manager.email,
            phone: manager.phone,
            image: manager.image,
            businessName: manager.businessName,
            businessDescription: manager.businessDescription,
            address: manager.address,
            city: manager.city,
            area: manager.area,
            website: manager.website,
            role: "manager",
          }
        : null;

      return {
        ...pkg,
        ...(manager
          ? {
              managerName: manager.businessName || manager.name || "Manager",
            }
          : {}),
        ...(category ? { categoryName: category.name } : {}),
        bookingCount: bookingCounts.get(pkg._id) ?? 0,
        manager: managerProfile,
        category: category
          ? { _id: category._id, name: category.name, slug: category.slug }
          : null,
      };
    })
    .filter((pkg): pkg is AdminPackage => pkg !== null);
}

export async function listAdminPackages(
  appDb: Db,
  authDb: Db,
  managerIds?: string[],
): Promise<AdminPackage[]> {
  const filter: Filter<AnyDocument> = { isDeleted: { $ne: true } };
  if (managerIds && managerIds.length > 0) {
    filter.managerId = { $in: managerIds };
  }

  const docs = await appDb
    .collection(PACKAGES_COLLECTION)
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();

  return enrichPackages(appDb, authDb, docs);
}

export async function getAdminPackage(
  appDb: Db,
  authDb: Db,
  packageId: string,
): Promise<AdminPackage | null> {
  const objectId = toObjectId(packageId);
  if (!objectId) return null;

  const doc = await appDb.collection(PACKAGES_COLLECTION).findOne({
    _id: objectId,
    isDeleted: { $ne: true },
  });
  if (!doc) return null;

  const [pkg] = await enrichPackages(appDb, authDb, [doc]);
  return pkg ?? null;
}

export async function listAdminCustomers(
  appDb: Db,
  authDb: Db,
): Promise<AdminCustomer[]> {
  const [users, bookings] = await Promise.all([
    authDb
      .collection(USERS_COLLECTION)
      .find({})
      .sort({ createdAt: -1 })
      .toArray(),
    appDb
      .collection(BOOKINGS_COLLECTION)
      .find({})
      .project({
        customerId: 1,
        totalAmount: 1,
        paymentStatus: 1,
        eventDate: 1,
        createdAt: 1,
      })
      .toArray(),
  ]);

  const stats = new Map<
    string,
    { count: number; paidTotal: number; lastBookingAt?: string }
  >();

  for (const raw of bookings) {
    const record = asDocument(raw);
    if (!record) continue;
    const customerId = stringifyId(record.customerId);
    const current = stats.get(customerId) ?? { count: 0, paidTotal: 0 };
    current.count += 1;
    if (record.paymentStatus === "Paid") {
      current.paidTotal += readNumber(record, "totalAmount") ?? 0;
    }
    const bookingDate =
      toIsoString(record.eventDate) ?? toIsoString(record.createdAt);
    if (
      bookingDate &&
      (!current.lastBookingAt ||
        new Date(bookingDate).getTime() >
          new Date(current.lastBookingAt).getTime())
    ) {
      current.lastBookingAt = bookingDate;
    }
    stats.set(customerId, current);
  }

  return users
    .map((raw): AdminCustomer | null => {
      const user = serializeUserRecord(raw);
      if (!user) return null;
      const userStats = stats.get(user.id) ?? {
        count: 0,
        paidTotal: 0,
      };
      const role: Role =
        user.role === "manager" || user.role === "admin"
          ? user.role
          : "customer";

      return {
        id: user.id,
        name: user.name ?? "Unnamed customer",
        email: user.email ?? "",
        ...(user.phone ? { phone: user.phone } : {}),
        ...(user.image ? { image: user.image } : {}),
        role,
        isActive: user.isActive !== false,
        ...(user.createdAt ? { createdAt: user.createdAt } : {}),
        ...(user.updatedAt ? { updatedAt: user.updatedAt } : {}),
        bookingCount: userStats.count,
        paidTotal: userStats.paidTotal,
        ...(userStats.lastBookingAt
          ? { lastBookingAt: userStats.lastBookingAt }
          : {}),
      };
    })
    .filter((customer): customer is AdminCustomer => customer !== null);
}

export function isManagerRecordActive(
  profile: AnyDocument | null,
  authUser: AnyDocument | null,
): boolean {
  const authActive = authUser ? authUser.isActive !== false : true;
  const profileActive = profile ? profile.isActive !== false : true;
  return authActive && profileActive;
}

export async function listAdminTransactions(
  appDb: Db,
  authDb: Db,
): Promise<AdminTransaction[]> {
  const paymentDocs = await appDb
    .collection(PAYMENTS_COLLECTION)
    .find({})
    .sort({ createdAt: -1 })
    .limit(1000)
    .toArray();

  const paymentRecords = paymentDocs
    .map((raw) => asDocument(raw))
    .filter((record): record is AnyDocument => record !== null);

  const paymentBookingIds = new Set<string>();
  const paymentBookingObjectIds: ObjectId[] = [];
  for (const record of paymentRecords) {
    const bookingId = stringifyId(record.bookingId);
    if (!bookingId) continue;
    paymentBookingIds.add(bookingId);
    const objectId = toObjectId(bookingId);
    if (objectId) paymentBookingObjectIds.push(objectId);
  }

  const [paidBookingDocs, awaitingBookingDocs] = await Promise.all([
    paymentBookingObjectIds.length > 0
      ? appDb
          .collection(BOOKINGS_COLLECTION)
          .find({ _id: { $in: paymentBookingObjectIds } })
          .toArray()
      : Promise.resolve([]),
    appDb
      .collection(BOOKINGS_COLLECTION)
      .find({
        status: "Completed",
        paymentStatus: { $in: ["Unpaid", "Failed"] },
      })
      .sort({ eventDate: 1 })
      .limit(1000)
      .toArray(),
  ]);

  const bookingDocsById = new Map<string, AnyDocument>();
  for (const raw of [...paidBookingDocs, ...awaitingBookingDocs]) {
    const record = asDocument(raw);
    if (!record) continue;
    bookingDocsById.set(stringifyId(record._id), record);
  }

  const [enrichedBookings, userLookup, managerLookup] = await Promise.all([
    enrichBookings(appDb, authDb, Array.from(bookingDocsById.values())),
    getUserLookup(authDb),
    getManagerLookup(appDb, authDb),
  ]);
  const bookingMap = new Map(
    enrichedBookings.map((booking) => [booking._id, booking]),
  );

  const transactions: AdminTransaction[] = paymentRecords.map((record) => {
    const paymentId = stringifyId(record._id);
    const bookingId = stringifyId(record.bookingId);
    const booking = bookingMap.get(bookingId);
    const customerId = booking?.customerId ?? stringifyId(record.customerId);
    const managerId = booking?.managerId ?? stringifyId(record.managerId);
    const customer = userLookup.get(customerId);
    const manager = managerLookup.get(managerId);
    const createdAt =
      toIsoString(record.createdAt) ??
      toIsoString(record.updatedAt) ??
      booking?.createdAt;

    return {
      _id: paymentId,
      bookingId,
      customerId,
      managerId,
      ...(booking?.packageId ? { packageId: booking.packageId } : {}),
      ...(booking?.packageSnapshot
        ? { packageSnapshot: booking.packageSnapshot }
        : {}),
      eventType: booking?.eventType ?? "Catering payment",
      eventDate: booking?.eventDate ?? "",
      location: booking?.location ?? "",
      guestCount: booking?.guestCount ?? 0,
      ...(booking?.specialInstructions
        ? { specialInstructions: booking.specialInstructions }
        : {}),
      ...(booking?.paymentHistory
        ? { paymentHistory: booking.paymentHistory }
        : {}),
      totalAmount: readNumber(record, "amount") ?? booking?.totalAmount ?? 0,
      status: booking?.status ?? "Completed",
      paymentStatus: serializePaymentStatus(record.status),
      transactionId:
        readString(record, "transactionId") ?? `payment-${paymentId}`,
      paymentMethod:
        readString(record, "method") ??
        readString(record, "paymentMethod") ??
        "Online payment",
      ...(booking?.customerName || customer?.name
        ? { customerName: booking?.customerName ?? customer?.name }
        : {}),
      ...(booking?.customerEmail || customer?.email
        ? { customerEmail: booking?.customerEmail ?? customer?.email }
        : {}),
      ...(booking?.managerName || manager?.name || manager?.businessName
        ? {
            managerName:
              booking?.managerName ?? manager?.name ?? manager?.businessName,
          }
        : {}),
      ...(booking?.managerBusinessName || manager?.businessName
        ? {
            managerBusinessName:
              booking?.managerBusinessName ?? manager?.businessName,
          }
        : {}),
      ...(booking?.packageName
        ? { packageName: booking.packageName }
        : booking?.packageSnapshot?.name
          ? { packageName: booking.packageSnapshot.name }
          : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(booking?.updatedAt ? { updatedAt: booking.updatedAt } : {}),
    };
  });

  const awaitingWithoutPayment = enrichedBookings
    .filter((booking) => !paymentBookingIds.has(booking._id))
    .filter(
      (booking) =>
        booking.status === "Completed" &&
        (booking.paymentStatus === "Unpaid" ||
          booking.paymentStatus === "Failed"),
    )
    .map<AdminTransaction>((booking) => ({
      ...booking,
      _id: `awaiting-${booking._id}`,
      bookingId: booking._id,
      transactionId: "",
      paymentMethod: "Not started",
    }));

  return [...transactions, ...awaitingWithoutPayment].sort(
    (a, b) =>
      new Date(b.createdAt ?? 0).getTime() -
      new Date(a.createdAt ?? 0).getTime(),
  );
}
