import { ApiError, type ApiRequestOptions } from "@/lib/api";

type AdminQueryValue = string | number | boolean | null | undefined;

export interface AdminRequestOptions
  extends Omit<ApiRequestOptions, "body" | "query" | "token"> {
  body?: unknown;
  query?: Record<string, AdminQueryValue>;
}

function buildAdminUrl(
  path: string,
  query?: Record<string, AdminQueryValue>,
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  let url = `/api/admin${normalizedPath}`;

  if (query) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    }
    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  return url;
}

function extractErrorMessage(
  data: unknown,
  status: number,
  statusText: string,
): string {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    const candidate = record.message ?? record.error;
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }
  }
  if (statusText) return statusText;
  return `Request failed with status ${status}`;
}

export async function adminFetch<T>(
  path: string,
  options: AdminRequestOptions = {},
): Promise<T> {
  const { body, query, headers: headersOption, ...init } = options;
  const headers = new Headers(headersOption);

  let requestBody: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    if (typeof body === "string" || body instanceof FormData) {
      requestBody = body;
    } else {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      requestBody = JSON.stringify(body);
    }
  }

  let response: Response;
  try {
    response = await fetch(buildAdminUrl(path, query), {
      ...init,
      credentials: "same-origin",
      headers,
      body: requestBody,
      cache: init.cache ?? "no-store",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the server. Please check your connection and try again.",
      0,
    );
  }

  if (response.status === 204 || response.status === 205) {
    if (!response.ok) {
      throw new ApiError(
        extractErrorMessage(null, response.status, response.statusText),
        response.status,
      );
    }
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  let data: unknown = null;

  if (
    contentType.includes("application/json") ||
    contentType.includes("+json")
  ) {
    data = await response.json().catch(() => null);
  } else {
    const text = await response.text();
    data = text || null;
  }

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(data, response.status, response.statusText),
      response.status,
      data,
    );
  }

  return data as T;
}

export const adminApi = {
  get: <T>(path: string, options?: AdminRequestOptions) =>
    adminFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: AdminRequestOptions) =>
    adminFetch<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: AdminRequestOptions) =>
    adminFetch<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: AdminRequestOptions) =>
    adminFetch<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: AdminRequestOptions) =>
    adminFetch<T>(path, { ...options, method: "DELETE" }),
};
