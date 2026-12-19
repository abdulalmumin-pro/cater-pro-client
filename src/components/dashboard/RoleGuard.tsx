"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Spinner } from "@/components/shared/Spinner";
import { useSession } from "@/lib/auth-client";
import { normalizeDashboardRole, type DashboardRole } from "./navigation";

interface RoleGuardProps {
  role: DashboardRole;
  children: ReactNode;
}

export function RoleGuard({ role, children }: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  // TODO(manual): Wire this guard to your real session provider if your auth
  // client changes. It currently reads Better Auth's `useSession()` and expects
  // `session.user.role` to be "customer", "manager", or "admin".
  const { data: session, isPending } = useSession();

  // Dashboard pages opt out of instant-navigation validation (`instant = false`)
  // because this guard intentionally waits for the session before rendering.
  const isAuthenticated = Boolean(session?.user);
  const sessionRole = session?.user
    ? normalizeDashboardRole(session.user.role)
    : null;
  const isAllowed = isAuthenticated && sessionRole === role;

  useEffect(() => {
    if (isPending) return;

    if (!isAuthenticated) {
      const search =
        typeof window === "undefined" ? "" : window.location.search;
      const redirectTo = `${pathname || `/dashboard/${role}`}${search}`;
      router.replace(`/login?redirect=${encodeURIComponent(redirectTo)}`);
      return;
    }

    if (!isAllowed) {
      router.replace("/unauthorized");
    }
  }, [
    isAllowed,
    isAuthenticated,
    isPending,
    pathname,
    role,
    router,
  ]);

  if (isPending || !isAuthenticated || !isAllowed) {
    const message = isPending
      ? "Checking your access..."
      : !isAuthenticated
        ? "Redirecting to sign in..."
        : "You do not have access to this workspace. Redirecting...";

    return (
      <main className="flex min-h-[60vh] flex-1 items-center justify-center px-4 py-16">
        <div
          role="status"
          aria-live="polite"
          className="flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-10 text-center shadow-card"
        >
          {isPending ? (
            <Spinner size="lg" />
          ) : (
            <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <ShieldAlert className="size-6" aria-hidden="true" />
            </span>
          )}
          <p className="font-heading text-lg font-semibold text-foreground">
            {message}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isPending
              ? "Please wait while we confirm your account and role."
              : !isAuthenticated
                ? "Sign in with the right account to open your dashboard."
                : "Each dashboard is limited to its matching account role."}
          </p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
