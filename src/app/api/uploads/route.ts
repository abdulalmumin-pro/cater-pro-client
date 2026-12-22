import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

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
  const role = (session?.user as { role?: string | null } | undefined)?.role;
  const isActive = (
    session?.user as { isActive?: boolean | null } | undefined
  )?.isActive;

  if (!session?.user) {
    return jsonError("You must be signed in to upload images.", 401);
  }

  if (isActive === false) {
    return jsonError("Your account is inactive. Contact an admin for access.", 403);
  }

  if (role !== "manager" && role !== "admin") {
    return jsonError("Only managers and admins can upload package images.", 403);
  }

  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    return jsonError(
      "Image uploads are not configured. Set IMGBB_API_KEY in the client environment and restart the server.",
      503,
    );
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

  const base64Image = Buffer.from(await file.arrayBuffer()).toString("base64");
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
    return jsonError(
      payload?.error?.message ||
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
