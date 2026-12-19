"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { extractApiList, getApiErrorMessage } from "@/lib/data";
import { normalizeBooking } from "@/lib/normalizers";
import type { Booking } from "@/types";

export type BookingScope = "customer" | "manager" | "manager-events";

export type BookingsState =
  | { status: "loading" }
  | { status: "success"; bookings: Booking[] }
  | { status: "error"; message: string };

interface UseBookingsOptions {
  enabled?: boolean;
}

const scopeEndpoints: Record<BookingScope, string> = {
  customer: "/bookings/my",
  manager: "/manager/bookings",
  "manager-events": "/manager/events",
};

export function useBookings(
  scope: BookingScope,
  { enabled = true }: UseBookingsOptions = {},
) {
  const endpoint = scopeEndpoints[scope];
  const [state, setState] = useState<BookingsState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    async function loadBookings() {
      setState({ status: "loading" });

      try {
        const payload = await api.get<unknown>(endpoint, {
          cache: "no-store",
        });
        if (!active) return;

        const bookings = extractApiList(payload)
          .map((item, index) => normalizeBooking(item, index))
          .filter((item): item is Booking => item !== null);

        setState({ status: "success", bookings });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load bookings. Please try again.",
          ),
        });
      }
    }

    void loadBookings();

    return () => {
      active = false;
    };
  }, [enabled, endpoint, refreshKey]);

  return {
    state,
    refresh,
    setState,
  };
}
