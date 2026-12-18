const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

type QueryValue = string | number | boolean | null | undefined;
type JsonBody = Record<string, unknown> | unknown[];

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

// TODO(manual): replace with real BetterAuth/session token retrieval.
export async function getToken(): Promise<string | null> {
  return null;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: BodyInit | JsonBody | null;
  query?: Record<string, QueryValue>;
  token?: string | null;
}

function isJsonBody(body: ApiRequestOptions["body"]): body is JsonBody {
  if (body === null || body === undefined || typeof body !== "object") {
    return false;
  }
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    return false;
  }
  if (typeof Blob !== "undefined" && body instanceof Blob) {
    return false;
  }
  if (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) {
    return false;
  }
  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
    return false;
  }
  if (typeof ReadableStream !== "undefined" && body instanceof ReadableStream) {
    return false;
  }
  return true;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  let url = /^https?:\/\//.test(path)
    ? path
    : API_URL
      ? `${API_URL}${normalizedPath}`
      : normalizedPath;

  if (query) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    }
    const queryString = params.toString();
    if (queryString) {
      url += `${url.includes("?") ? "&" : "?"}${queryString}`;
    }
  }

  return url;
}

function extractErrorMessage(data: unknown, status: number, statusText: string) {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    const candidate = record.message ?? record.error;
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }
    if (candidate && typeof candidate === "object") {
      const nested = (candidate as Record<string, unknown>).message;
      if (typeof nested === "string" && nested.trim()) {
        return nested;
      }
    }
  }
  if (statusText) {
    return statusText;
  }
  return `Request failed with status ${status}`;
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    body,
    query,
    token: tokenOption,
    headers: headersOption,
    ...init
  } = options;

  const headers = new Headers(headersOption);
  const token = tokenOption !== undefined ? tokenOption : await getToken();

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let requestBody: BodyInit | undefined;
  if (isJsonBody(body)) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    requestBody = JSON.stringify(body);
  } else if (body !== null && body !== undefined) {
    requestBody = body;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...init,
      headers,
      body: requestBody,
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

type ShortcutOptions = Omit<ApiRequestOptions, "method" | "body">;

export const api = {
  get: <T>(path: string, options?: ShortcutOptions) =>
    apiFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(
    path: string,
    body?: ApiRequestOptions["body"],
    options?: ShortcutOptions,
  ) => apiFetch<T>(path, { ...options, method: "POST", body }),
  put: <T>(
    path: string,
    body?: ApiRequestOptions["body"],
    options?: ShortcutOptions,
  ) => apiFetch<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(
    path: string,
    body?: ApiRequestOptions["body"],
    options?: ShortcutOptions,
  ) => apiFetch<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: ShortcutOptions) =>
    apiFetch<T>(path, { ...options, method: "DELETE" }),
};
