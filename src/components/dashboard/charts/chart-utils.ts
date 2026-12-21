import type { BookingStatus } from "@/types";

export const BOOKING_STATUS_ORDER: BookingStatus[] = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
];

export const STATUS_COLORS: Record<BookingStatus, string> = {
  Pending: "#8a5a00",
  Confirmed: "#166534",
  Preparation: "#1d4ed8",
  "In Progress": "#6d28d9",
  Completed: "#0f766e",
  Rejected: "#b42318",
  Cancelled: "#6b5a4e",
};

export const tooltipStyle = {
  borderRadius: 12,
  borderColor: "#e6d8c8",
  background: "#fffdf9",
  color: "#231a14",
  fontSize: 12,
} as const;

export function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
}

export function formatMonthLabel(month: string): {
  label: string;
  fullLabel: string;
} {
  const match = /^(\d{4})-(\d{2})$/.exec(month.trim());
  if (!match) {
    return { label: month, fullLabel: month };
  }

  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return {
    label: date.toLocaleString("en-US", { month: "short" }),
    fullLabel: date.toLocaleString("en-US", {
      month: "long",
      year: "numeric",
    }),
  };
}
