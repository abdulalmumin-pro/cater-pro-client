"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CalendarCheck,
  LayoutDashboard,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import {
  dashboardRoleConfig,
  type DashboardRole,
} from "@/components/dashboard/navigation";

interface ProfileViewProps {
  role: DashboardRole;
}

function getInitials(name?: string | null) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts.length === 0) return "U";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const roleHighlights: Record<
  DashboardRole,
  Array<{ label: string; description: string; href: string; icon: typeof UserRound }>
> = {
  customer: [
    {
      label: "My bookings",
      description: "Track requests, event details, and payment status.",
      href: "/dashboard/customer/bookings",
      icon: CalendarCheck,
    },
    {
      label: "Browse packages",
      description: "Compare menus, pricing, and guest minimums.",
      href: "/dashboard/customer/packages",
      icon: LayoutDashboard,
    },
  ],
  manager: [
    {
      label: "My packages",
      description: "Create and update the menus customers can book.",
      href: "/dashboard/manager/packages",
      icon: Briefcase,
    },
    {
      label: "Bookings",
      description: "Accept or decline incoming booking requests.",
      href: "/dashboard/manager/bookings",
      icon: CalendarCheck,
    },
  ],
  admin: [
    {
      label: "Categories",
      description: "Organize how packages are grouped in the catalog.",
      href: "/dashboard/admin/categories",
      icon: LayoutDashboard,
    },
    {
      label: "Packages",
      description: "Review the public catering package catalog.",
      href: "/dashboard/admin/packages",
      icon: Briefcase,
    },
  ],
};

export function ProfileView({ role }: ProfileViewProps) {
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const roleConfig = dashboardRoleConfig[role];
  const highlights = roleHighlights[role];

  if (isPending) {
    return (
      <div className="space-y-4" aria-label="Loading profile" aria-busy="true">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-56" />
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {user?.image ? (
            <Image
              src={user.image}
              alt={user.name ? `${user.name} profile picture` : "Profile picture"}
              width={72}
              height={72}
              unoptimized
              className="size-18 rounded-2xl object-cover ring-2 ring-primary/15"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-18 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl font-semibold text-primary-foreground shadow-sm"
            >
              {getInitials(user?.name)}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                {user?.name ?? "CaterPro account"}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                {roleConfig.label}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Mail className="size-4" aria-hidden="true" />
              {user?.email ?? "No email available"}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {roleConfig.description}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserRound className="size-4" aria-hidden="true" />
            </span>
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Account details
            </h2>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-3">
              <dt className="text-muted-foreground">Full name</dt>
              <dd className="text-right font-medium text-foreground">
                {user?.name ?? "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-3">
              <dt className="text-muted-foreground">Email address</dt>
              <dd className="min-w-0 break-all text-right font-medium text-foreground">
                {user?.email ?? "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-3">
              <dt className="text-muted-foreground">Workspace role</dt>
              <dd className="text-right font-medium text-foreground">
                {roleConfig.label}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-muted-foreground">Account ID</dt>
              <dd className="max-w-44 truncate text-right font-mono text-xs text-muted-foreground">
                {user?.id ?? "—"}
              </dd>
            </div>
          </dl>

          <p className="mt-5 rounded-xl border border-border bg-background/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
            Your name, email, and sign-in method are managed by your CaterPro
            account. Profile editing endpoints are not available on the server
            yet.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Workspace shortcuts
            </h2>
          </div>

          <div className="mt-5 space-y-3">
            {highlights.map(({ label, description, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-center gap-3 rounded-xl border border-border bg-background/60 p-3.5 transition-colors hover:border-primary/25 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    {description}
                  </span>
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/dashboard/${role}`}>Back to overview</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/">Visit public website</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
