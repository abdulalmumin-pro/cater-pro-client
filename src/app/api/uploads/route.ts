import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_MULTIPART_OVERHEAD_BYTES = 1024 * 1024;
const UPLOAD_WINDOW_MS = 60_000;
const MAX_UPLOADS_PER_WINDOW = 12;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const uploadRateLimit = new Map<string, { count: number; resetAt: number }>();

function checkUploadRateLimit(userId: string): boolean {
  const now = Date.now();

  if (uploadRateLimit.size > 1000) {
    for (const [key, entry] of uploadRateLimit) {
      if (entry.resetAt <= now) uploadRateLimit.delete(key);
    }
  }

  const entry = uploadRateLimit.get(userId);
  if (!entry || entry.resetAt <= now) {
    uploadRateLimit.set(userId, {
      count: 1,
      resetAt: now + UPLOAD_WINDOW_MS,
    });
    return true;
  }

  if (entry.count >= MAX_UPLOADS_PER_WINDOW) {
    return false;
  }

  entry.count += 1;
  return true;
}

function hasValidImageSignature(bytes: Buffer, mimeType: string): boolean {
  if (bytes.length < 4) return false;

  if (mimeType === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return (
      bytes.length >= signature.length &&
      signature.every((value, index) => bytes[index] === value)
    );
  }

  if (mimeType === "image/gif") {
    const header = bytes.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }

  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  return false;
}

interface ImgbbResponse {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
    thumb?: { url?: string };
  };
  error?: { message?: string };
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  const isActive = (
    session?.user as { isActive?: boolean | null } | undefined
  )?.isActive;

  if (!session?.user) {
    return jsonError("You must be signed in to upload images.", 401);
  }

  if (isActive === false) {
    return jsonError("Your account is inactive. Contact an admin for access.", 403);
  }

  if (!session.user.id) {
    return jsonError("You must be signed in to upload images.", 401);
  }

  if (!checkUploadRateLimit(session.user.id)) {
    return jsonError(
      "Too many uploads. Please wait a moment and try again.",
      429,
    );
  }

  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    return jsonError(
      "Image uploads are not configured. Set IMGBB_API_KEY in the client environment and restart the server.",
      503,
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "");
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_IMAGE_BYTES + MAX_MULTIPART_OVERHEAD_BYTES
  ) {
    return jsonError("Image must be 5 MB or smaller.", 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Invalid upload request. Choose an image file and try again.", 400);
  }

  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return jsonError("Choose an image file to upload.", 400);
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return jsonError("Upload a JPG, PNG, WebP, or GIF image.", 400);
  }

  if (file.size === 0) {
    return jsonError("The selected image file is empty.", 400);
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return jsonError("Image must be 5 MB or smaller.", 413);
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length === 0) {
    return jsonError("The selected image file is empty.", 400);
  }
  if (bytes.length > MAX_IMAGE_BYTES) {
    return jsonError("Image must be 5 MB or smaller.", 413);
  }
  if (!hasValidImageSignature(bytes, file.type)) {
    return jsonError(
      "The selected file is not a valid JPG, PNG, WebP, or GIF image.",
      400,
    );
  }

  const base64Image = bytes.toString("base64");
  const uploadName =
    file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[^\w.-]+/g, "-")
      .slice(0, 60) || "caterpro-image";

  const upstreamBody = new FormData();
  upstreamBody.append("image", base64Image);
  upstreamBody.append("name", uploadName);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  let upstream: Response;
  try {
    upstream = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: upstreamBody,
        cache: "no-store",
        signal: controller.signal,
      },
    );
  } catch {
    return jsonError(
      "Unable to reach the image host. Check your connection and try again.",
      502,
    );
  } finally {
    clearTimeout(timeout);
  }

  const payload = (await upstream.json().catch(() => null)) as ImgbbResponse | null;

  if (
    !upstream.ok ||
    !payload?.success ||
    !payload.data?.url ||
    !/^https?:\/\//i.test(payload.data.url)
  ) {
    console.error(
      "Image host upload failed:",
      payload?.error?.message ?? `HTTP ${upstream.status}`,
    );
    return jsonError(
      "The image host rejected the upload. Please try again.",
      502,
    );
  }

  return NextResponse.json({
    success: true,
    url: payload.data.url,
    ...(payload.data.thumb?.url
      ? { thumbnailUrl: payload.data.thumb.url }
      : {}),
  });
}
