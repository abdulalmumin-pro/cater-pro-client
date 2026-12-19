"use client";

import { useEffect } from "react";
import { Spinner } from "@/components/shared/Spinner";
import { useSession } from "@/lib/auth-client";
import { normalizeDashboardRole } from "./navigation";

export function DashboardRedirect() {
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;

    if (!session?.user) {
      window.location.replace("/login?redirect=%2Fdashboard");
      return;
    }

    const role = normalizeDashboardRole(session.user.role);
    window.location.replace(`/dashboard/${role}`);
  }, [isPending, session]);

  return (
    <main className="flex min-h-[60vh] flex-1 items-center justify-center px-4 py-16">
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-4 text-sm font-medium text-muted-foreground shadow-xs"
      >
        <Spinner size="sm" />
        {isPending ? "Checking your session..." : "Opening your dashboard..."}
      </div>
    </main>
  );
}
