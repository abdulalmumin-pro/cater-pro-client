"use client";

import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "@/lib/data";
import { listCustomerPayments } from "@/lib/payments";
import type { PaymentRecord } from "@/types";

export type CustomerPaymentsState =
  | { status: "loading" }
  | { status: "success"; payments: PaymentRecord[] }
  | { status: "error"; message: string };

interface UseCustomerPaymentsOptions {
  enabled?: boolean;
}

export function useCustomerPayments(
  { enabled = true }: UseCustomerPaymentsOptions = {},
) {
  const [state, setState] = useState<CustomerPaymentsState>({
    status: "loading",
  });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    async function loadPayments() {
      setState({ status: "loading" });

      try {
        const payments = await listCustomerPayments();
        if (!active) return;
        setState({ status: "success", payments });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load your payments. Please try again.",
          ),
        });
      }
    }

    void loadPayments();

    return () => {
      active = false;
    };
  }, [enabled, refreshKey]);

  return { state, refresh };
}
