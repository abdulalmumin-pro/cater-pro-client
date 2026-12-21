"use client";

import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "@/lib/data";
import {
  fetchAdminStats,
  fetchCustomerStats,
  fetchManagerStats,
} from "@/lib/stats";
import type { AdminStats, CustomerStats, ManagerStats } from "@/types/stats";

export type StatsState<T> =
  | { status: "loading" }
  | { status: "success"; stats: T }
  | { status: "error"; message: string };

interface UseStatsOptions {
  enabled?: boolean;
}

function useStatsResource<T>(
  loader: () => Promise<T>,
  fallbackMessage: string,
  { enabled = true }: UseStatsOptions = {},
) {
  const [state, setState] = useState<StatsState<T>>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    async function loadStats() {
      setState({ status: "loading" });
      try {
        const stats = await loader();
        if (!active) return;
        setState({ status: "success", stats });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(error, fallbackMessage),
        });
      }
    }

    void loadStats();

    return () => {
      active = false;
    };
  }, [enabled, fallbackMessage, loader, refreshKey]);

  return { state, refresh };
}

export function useCustomerStats(options: UseStatsOptions = {}) {
  return useStatsResource<CustomerStats>(
    fetchCustomerStats,
    "We couldn't load your overview statistics. Please try again.",
    options,
  );
}

export function useManagerStats(options: UseStatsOptions = {}) {
  return useStatsResource<ManagerStats>(
    fetchManagerStats,
    "We couldn't load your overview statistics. Please try again.",
    options,
  );
}

export function useAdminStats(options: UseStatsOptions = {}) {
  return useStatsResource<AdminStats>(
    fetchAdminStats,
    "We couldn't load the platform overview statistics. Please try again.",
    options,
  );
}
