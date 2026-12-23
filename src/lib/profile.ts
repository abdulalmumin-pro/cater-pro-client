import { api } from "@/lib/api";
import { extractApiRecord } from "@/lib/data";

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  image: string;
  role: string;
}

export interface UpdateAccountProfileInput {
  name: string;
  phone: string;
  image: string;
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value.trim() : "";
}

function normalizeAccountProfile(payload: unknown): AccountProfile | null {
  const record = extractApiRecord(payload);
  if (!record) return null;

  const id = readString(record, "id") || readString(record, "_id");
  const email = readString(record, "email");
  const name = readString(record, "name");

  if (!id && !email && !name) {
    return null;
  }

  return {
    id,
    name,
    email,
    phone: readString(record, "phone"),
    image: readString(record, "image"),
    role: readString(record, "role"),
  };
}

export async function fetchMyProfile(): Promise<AccountProfile> {
  const payload = await api.get<unknown>("/profile", { cache: "no-store" });
  const profile = normalizeAccountProfile(payload);

  if (!profile) {
    throw new Error("The server returned an unreadable profile response.");
  }

  return profile;
}

export async function updateMyProfile(
  input: UpdateAccountProfileInput,
): Promise<AccountProfile> {
  const payload = await api.patch<unknown>("/profile", {
    name: input.name,
    phone: input.phone,
    image: input.image,
  });
  const profile = normalizeAccountProfile(payload);

  if (!profile) {
    throw new Error("The server returned an unreadable profile response.");
  }

  return profile;
}
