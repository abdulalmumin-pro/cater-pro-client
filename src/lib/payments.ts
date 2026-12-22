import { api } from "@/lib/api";
import { extractApiList, extractApiRecord } from "@/lib/data";
import { normalizePaymentRecord } from "@/lib/normalizers";
import { PAYMENT_STATUSES, type PaymentRecord, type PaymentStatus } from "@/types";

const TRANSACTION_ID_KEYS = [
  "transactionId",
  "transaction_id",
  "transactionID",
  "trxId",
  "trx_id",
  "txnId",
  "txn_id",
  "tran_id",
  "paymentId",
  "payment_id",
  "paymentID",
  "reference",
  "referenceId",
  "reference_id",
];

const GATEWAY_URL_KEYS = [
  "gatewayUrl",
  "gatewayURL",
  "gateway_url",
  "GatewayPageURL",
  "gatewayPageURL",
  "gatewayPageUrl",
  "paymentUrl",
  "paymentURL",
  "payment_url",
  "paymentLink",
  "payment_link",
  "redirectUrl",
  "redirectURL",
  "redirect_url",
  "checkoutUrl",
  "checkoutURL",
  "checkout_url",
  "bkashURL",
  "bkashUrl",
  "url",
];

const PAYMENT_STATUS_KEYS = ["status", "paymentStatus", "payment_status"];

const NESTED_RECORD_KEYS = [
  "data",
  "payment",
  "transaction",
  "gatewayResponse",
  "gateway",
  "result",
  "redirect",
];

const TRANSACTION_QUERY_KEYS = [
  "transactionId",
  "transaction_id",
  "transactionID",
  "transaction",
  "trxId",
  "trx_id",
  "txnId",
  "txn_id",
  "tran_id",
  "paymentId",
  "payment_id",
  "paymentID",
  "reference",
  "referenceId",
  "reference_id",
  "id",
];

const NORMALIZED_TRANSACTION_QUERY_KEYS = new Set(
  TRANSACTION_QUERY_KEYS.map((key) => key.replace(/[^a-z0-9]/gi, "").toLowerCase()),
);

export type PaymentOutcomeStatus = PaymentStatus | "Unknown";

export interface InitiateBookingPaymentResult {
  transactionId: string | null;
  gatewayUrl: string | null;
}

export interface VerifyBookingPaymentResult {
  transactionId: string | null;
  status: PaymentOutcomeStatus;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function findFirstString(
  value: unknown,
  keys: readonly string[],
  depth = 0,
  seen = new WeakSet<object>(),
): string | null {
  if (depth > 4) return null;

  const record = asRecord(value);
  if (!record || seen.has(record)) return null;
  seen.add(record);

  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  for (const key of NESTED_RECORD_KEYS) {
    if (!(key in record)) continue;
    const nested = findFirstString(record[key], keys, depth + 1, seen);
    if (nested) return nested;
  }

  return null;
}

function normalizePaymentStatus(value: string | null): PaymentOutcomeStatus {
  if (!value) return "Unknown";

  const normalized = value.trim().toLowerCase();
  const match = PAYMENT_STATUSES.find(
    (status) => status.toLowerCase() === normalized,
  );
  return match ?? "Unknown";
}

function normalizeGatewayUrl(value: string | null): string | null {
  if (!value) return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const base =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://caterpro.local";
    const url = new URL(trimmed, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

export function extractTransactionId(payload: unknown): string | null {
  return (
    findFirstString(extractApiRecord(payload) ?? payload, TRANSACTION_ID_KEYS) ??
    findFirstString(payload, TRANSACTION_ID_KEYS)
  );
}

export function extractGatewayUrl(payload: unknown): string | null {
  const record = extractApiRecord(payload) ?? payload;
  const url =
    findFirstString(record, GATEWAY_URL_KEYS) ??
    findFirstString(payload, GATEWAY_URL_KEYS);

  return normalizeGatewayUrl(url);
}

export function extractPaymentStatus(payload: unknown): PaymentOutcomeStatus {
  const record = extractApiRecord(payload) ?? payload;
  const status =
    findFirstString(record, PAYMENT_STATUS_KEYS) ??
    findFirstString(payload, PAYMENT_STATUS_KEYS);

  return normalizePaymentStatus(status);
}

export function getTransactionIdFromSearchParams(params: {
  get(name: string): string | null;
  forEach(callback: (value: string, key: string) => void): void;
}): string {
  for (const key of TRANSACTION_QUERY_KEYS) {
    const value = params.get(key)?.trim();
    if (value) return value;
  }

  let found = "";
  params.forEach((value, key) => {
    if (found) return;
    const normalizedKey = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
    if (!NORMALIZED_TRANSACTION_QUERY_KEYS.has(normalizedKey)) return;

    const trimmed = value.trim();
    if (trimmed) found = trimmed;
  });

  return found;
}

export async function initiateBookingPayment(
  bookingId: string,
  method: string,
): Promise<InitiateBookingPaymentResult> {
  const payload = await api.post<unknown>("/payments/initiate", {
    bookingId,
    method,
  });

  return {
    transactionId: extractTransactionId(payload),
    gatewayUrl: extractGatewayUrl(payload),
  };
}

export async function verifyBookingPayment(
  transactionId: string,
  gatewayParams?: Record<string, string>,
): Promise<VerifyBookingPaymentResult> {
  const payload = await api.post<unknown>("/payments/verify", {
    ...(gatewayParams ?? {}),
    transactionId,
  });

  return {
    transactionId: extractTransactionId(payload) ?? transactionId,
    status: extractPaymentStatus(payload),
  };
}

export async function listCustomerPayments(): Promise<PaymentRecord[]> {
  const payload = await api.get<unknown>("/payments/my", {
    cache: "no-store",
  });

  return extractApiList(payload)
    .map((item, index) => normalizePaymentRecord(item, index))
    .filter((item): item is PaymentRecord => item !== null);
}
