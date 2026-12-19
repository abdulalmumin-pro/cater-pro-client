"use client";

import Link from "next/link";
import { ArrowLeft, LayoutDashboard, LogIn } from "lucide-react";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { normalizeDashboardRole } from "@/components/dashboard/navigation";
import { useSession } from "@/lib/auth-client";

export function UnauthorizedActions() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return (
      <div
        className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
        aria-label="Loading account options"
      >
        <Skeleton className="h-12 w-48 rounded-xl" />
        <Skeleton className="h-12 w-36 rounded-xl" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button asChild size="lg">
          <Link href="/login">
            <LogIn aria-hidden="true" />
            Sign in
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/">
            <ArrowLeft aria-hidden="true" />
            Back to home
          </Link>
        </Button>
      </div>
    );
  }

  const role = normalizeDashboardRole(session.user.role);

  return (
    <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
      <Button asChild size="lg">
        <Link href={`/dashboard/${role}`}>
          <LayoutDashboard aria-hidden="true" />
          Go to my dashboard
        </Link>
      </Button>
      <Button asChild variant="outline" size="lg">
        <Link href="/">
          <ArrowLeft aria-hidden="true" />
          Back to home
        </Link>
      </Button>
    </div>
  );
}
