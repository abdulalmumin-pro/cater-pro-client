import type {
  Booking,
  BookingStatus,
  Category,
  FoodCategory,
  ManagerProfile,
  MenuItem,
  Package as CateringPackage,
  PackageDetail,
  PaymentRecord,
  PaymentStatus,
} from "@/types";
import { FOOD_CATEGORIES, BOOKING_STATUSES, PAYMENT_STATUSES } from "@/types";
import { getNumber, getString, toFiniteNumber } from "./data";

function toIsoString(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) {
    return value;
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return undefined;
}

function normalizeFoodCategory(value: string | null): FoodCategory | string {
  if (!value) return "Other";
  const match = FOOD_CATEGORIES.find(
    (item) => item.toLowerCase() === value.trim().toLowerCase(),
  );
  return match ?? value.trim();
}

export function normalizeMenuItem(value: unknown): MenuItem | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const name = getString(record, ["name", "title"]);
  if (!name) return null;

  const id = getString(record, ["_id", "id"]);

  return {
    ...(id ? { _id: id } : {}),
    name,
    description: getString(record, ["description"]) ?? "",
    foodCategory: normalizeFoodCategory(
      getString(record, ["foodCategory", "category", "categoryName"]),
    ),
    ...(getString(record, ["image", "imageUrl"])
      ? { image: getString(record, ["image", "imageUrl"]) ?? undefined }
      : {}),
  };
}

export function normalizeCategory(
  value: unknown,
  index = 0,
): Category | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const name = getString(record, ["name", "title"]);
  if (!name) return null;

  const id = getString(record, ["_id", "id"]) ?? `category-${index}`;

  return {
    _id: id,
    name,
    slug: getString(record, ["slug"]) ?? name.toLowerCase().replace(/\s+/g, "-"),
    description: getString(record, ["description"]) ?? "",
    ...(getString(record, ["image", "imageUrl"])
      ? { image: getString(record, ["image", "imageUrl"]) ?? undefined }
      : {}),
    ...(toIsoString(record.createdAt)
      ? { createdAt: toIsoString(record.createdAt) }
      : {}),
    ...(toIsoString(record.updatedAt)
      ? { updatedAt: toIsoString(record.updatedAt) }
      : {}),
  };
}

export function normalizeManager(value: unknown): ManagerProfile | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const manager: ManagerProfile = {
    _id: getString(record, ["_id", "id"]) ?? undefined,
    name: getString(record, ["name", "fullName"]) ?? undefined,
    email: getString(record, ["email"]) ?? undefined,
    phone: getString(record, ["phone", "phoneNumber"]) ?? undefined,
    image: getString(record, ["image", "avatar"]) ?? undefined,
    businessName: getString(record, ["businessName", "companyName"]) ?? undefined,
    businessDescription:
      getString(record, ["businessDescription", "description"]) ?? undefined,
    address: getString(record, ["address"]) ?? undefined,
    area: getString(record, ["area"]) ?? undefined,
    city: getString(record, ["city"]) ?? undefined,
    website: getString(record, ["website"]) ?? undefined,
    role: getString(record, ["role"]) ?? undefined,
  };

  return Object.values(manager).some(Boolean) ? manager : null;
}

function getCategoryId(record: Record<string, unknown>): string {
  const raw = record.categoryId ?? record.category;

  if (typeof raw === "string" && raw.trim()) {
    return raw.trim();
  }

  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return getString(raw as Record<string, unknown>, ["_id", "id"]) ?? "";
  }

  return "";
}

export function normalizePackage(
  value: unknown,
  index = 0,
): CateringPackage | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const name = getString(record, ["name", "title"]);
  if (!name) return null;

  const id = getString(record, ["_id", "id"]) ?? `package-${index}`;
  const rawMenuItems = Array.isArray(record.menuItems)
    ? record.menuItems
    : [];
  const menuItems = rawMenuItems
    .map((item) => normalizeMenuItem(item))
    .filter((item): item is MenuItem => item !== null);

  return {
    _id: id,
    managerId: getString(record, ["managerId"]) ?? "",
    name,
    description: getString(record, ["description"]) ?? "",
    categoryId: getCategoryId(record),
    ...(getString(record, ["image", "imageUrl", "coverImage"])
      ? {
          image:
            getString(record, ["image", "imageUrl", "coverImage"]) ?? undefined,
        }
      : {}),
    pricePerPerson: getNumber(record, ["pricePerPerson", "price"]) ?? 0,
    minGuests: getNumber(record, ["minGuests", "minimumGuests"]) ?? 1,
    additionalInfo: getString(record, ["additionalInfo"]) ?? "",
    isActive:
      typeof record.isActive === "boolean" ? record.isActive : true,
    isFeatured:
      typeof record.isFeatured === "boolean" ? record.isFeatured : false,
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

export function normalizePackageDetail(value: unknown): PackageDetail | null {
  const pkg = normalizePackage(value);
  if (!pkg || !value || typeof value !== "object") return null;

  const record = value as Record<string, unknown>;
  return {
    ...pkg,
    manager: normalizeManager(record.manager),
  };
}

function normalizeBookingStatus(value: unknown): BookingStatus {
  const normalized = typeof value === "string" ? value.trim() : "";
  const match = BOOKING_STATUSES.find(
    (status) => status.toLowerCase() === normalized.toLowerCase(),
  );
  return match ?? "Pending";
}

function normalizePaymentStatus(value: unknown): PaymentStatus {
  const normalized = typeof value === "string" ? value.trim() : "";
  const match = PAYMENT_STATUSES.find(
    (status) => status.toLowerCase() === normalized.toLowerCase(),
  );
  return match ?? "Unpaid";
}

export function normalizePaymentRecord(
  value: unknown,
  index: number,
): PaymentRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const id = getString(record, ["_id", "id"]);
  const bookingId = getString(record, ["bookingId", "booking_id"]);
  const managerId = getString(record, ["managerId", "manager_id"]);
  const amount = toFiniteNumber(record.amount);
  const method =
    getString(record, ["method", "paymentMethod", "gateway"]) ??
    "Online payment";
  const transactionId = getString(record, [
    "transactionId",
    "transaction_id",
    "trxId",
    "reference",
  ]);
  const paidAt = toIsoString(
    record.paidAt ?? record.processedAt ?? record.createdAt,
  );
  const createdAt = toIsoString(record.createdAt ?? record.paidAt);

  return {
    ...(id ? { _id: id } : { _id: `payment-${index}` }),
    ...(bookingId ? { bookingId } : {}),
    ...(managerId ? { managerId } : {}),
    amount: amount ?? 0,
    method,
    status: normalizePaymentStatus(record.status ?? "Paid"),
    ...(transactionId ? { transactionId } : {}),
    ...(paidAt ? { paidAt } : {}),
    ...(createdAt ? { createdAt } : {}),
  };
}

export function normalizeBooking(
  value: unknown,
  index = 0,
): Booking | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const id = getString(record, ["_id", "id"]) ?? `booking-${index}`;
  const rawSnapshot = record.packageSnapshot;
  let packageSnapshot: Booking["packageSnapshot"];

  if (
    rawSnapshot &&
    typeof rawSnapshot === "object" &&
    !Array.isArray(rawSnapshot)
  ) {
    const snapshot = rawSnapshot as Record<string, unknown>;
    const rawMenuItems = Array.isArray(snapshot.menuItems)
      ? snapshot.menuItems
      : [];
    const menuItems = rawMenuItems
      .map((item) => normalizeMenuItem(item))
      .filter((item): item is MenuItem => item !== null);

    packageSnapshot = {
      packageId: getString(snapshot, ["packageId", "_id"]) ?? "",
      managerId: getString(snapshot, ["managerId"]) ?? "",
      name: getString(snapshot, ["name"]) ?? "Catering package",
      description: getString(snapshot, ["description"]) ?? "",
      ...(getString(snapshot, ["image"])
        ? { image: getString(snapshot, ["image"]) ?? undefined }
        : {}),
      categoryId: getString(snapshot, ["categoryId"]) ?? "",
      pricePerPerson: getNumber(snapshot, ["pricePerPerson"]) ?? 0,
      minGuests: getNumber(snapshot, ["minGuests"]) ?? 1,
      additionalInfo: getString(snapshot, ["additionalInfo"]) ?? "",
      menuItems,
    };
  }

  const rawPaymentHistory = Array.isArray(record.paymentHistory)
    ? record.paymentHistory
    : [];
  const paymentHistory = rawPaymentHistory
    .map((item, index) => normalizePaymentRecord(item, index))
    .filter((item): item is PaymentRecord => item !== null);

  const customerName = getString(record, [
    "customerName",
    "customer_name",
  ]);
  const customerEmail = getString(record, [
    "customerEmail",
    "customer_email",
  ]);

  return {
    _id: id,
    customerId: getString(record, ["customerId"]) ?? "",
    ...(customerName ? { customerName } : {}),
    ...(customerEmail ? { customerEmail } : {}),
    managerId: getString(record, ["managerId"]) ?? "",
    ...(getString(record, ["packageId"])
      ? { packageId: getString(record, ["packageId"]) ?? undefined }
      : {}),
    ...(packageSnapshot ? { packageSnapshot } : {}),
    eventType: getString(record, ["eventType"]) ?? "Catering event",
    eventDate: toIsoString(record.eventDate) ?? "",
    location: getString(record, ["location"]) ?? "",
    guestCount: getNumber(record, ["guestCount"]) ?? 0,
    specialInstructions:
      getString(record, ["specialInstructions"]) ?? "",
    totalAmount: toFiniteNumber(record.totalAmount) ?? 0,
    status: normalizeBookingStatus(record.status),
    paymentStatus: normalizePaymentStatus(record.paymentStatus),
    ...(paymentHistory.length > 0 ? { paymentHistory } : {}),
    ...(toIsoString(record.createdAt)
      ? { createdAt: toIsoString(record.createdAt) }
      : {}),
    ...(toIsoString(record.updatedAt)
      ? { updatedAt: toIsoString(record.updatedAt) }
      : {}),
  };
}
