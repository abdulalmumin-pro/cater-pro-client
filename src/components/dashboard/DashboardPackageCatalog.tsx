import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Info } from "lucide-react";
import { PackagesExplorer } from "@/components/packages/PackagesExplorer";
import { PackagesGridSkeleton } from "@/components/packages/PackagesGridSkeleton";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import type { DashboardRole } from "@/components/dashboard/navigation";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";

function CatalogFallback() {
  return (
    <div aria-label="Loading package catalog" aria-busy="true">
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end border-t border-border/70 pt-4">
          <Skeleton className="h-8 w-32 rounded-lg" />
        </div>
      </div>
      <div className="mt-8">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="mt-5">
        <PackagesGridSkeleton />
      </div>
    </div>
  );
}

interface DashboardPackageCatalogProps {
  role: DashboardRole;
  title: string;
  description: string;
  action?: ReactNode;
  notice?: ReactNode;
}

export function DashboardPackageCatalog({
  role,
  title,
  description,
  action,
  notice,
}: DashboardPackageCatalogProps) {
  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role={role}
        title={title}
        description={description}
        action={action}
      />

      {notice}

      <Suspense fallback={<CatalogFallback />}>
        <PackagesExplorer />
      </Suspense>
    </div>
  );
}

export function AdminPackages() {
  return (
    <DashboardPackageCatalog
      role="admin"
      title="Packages"
      description="Review the public catering catalog as customers see it. Search, filter, and open any active package."
      action={
        <Button asChild variant="outline" size="sm">
          <Link href="/packages" target="_blank" rel="noreferrer">
            Open public catalog
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      }
      notice={
        <div className="flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm leading-relaxed text-muted-foreground">
          <Info
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <p>
            This workspace lists active packages from the public catalog.
            Admin-only moderation controls such as hiding or editing another
            manager&apos;s package need dedicated backend endpoints that are
            not available yet. Managers can update their own packages from
            their workspace.
          </p>
        </div>
      }
    />
  );
}

export function CustomerPackages() {
  return (
    <DashboardPackageCatalog
      role="customer"
      title="Browse Packages"
      description="Discover catering packages that fit your guest count, budget, and occasion."
      action={
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/customer/bookings">My bookings</Link>
        </Button>
      }
      notice={
        <div className="flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm leading-relaxed text-muted-foreground">
          <Info
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <p>
            Open any package to review its full menu and send a booking
            request. No payment is required when you book &mdash; full payment
            becomes available once your event is marked Completed.
          </p>
        </div>
      }
    />
  );
}
