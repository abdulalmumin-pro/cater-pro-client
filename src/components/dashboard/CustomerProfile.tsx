"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { Skeleton } from "@/components/shared/Skeleton";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { useSession } from "@/lib/auth-client";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";

const ACTIVE_EVENT_STATUSES = new Set(["Confirmed", "Preparation", "In Progress"]);

function getInitials(name?: string | null) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts.length === 0) return "U";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const shortcuts = [
  {
    label: "My bookings",
    description: "Track requests, event details, progress, and payments.",
    href: "/dashboard/customer/bookings",
    icon: CalendarCheck,
  },
  {
    label: "Browse packages",
    description: "Compare menus, pricing, and guest minimums.",
    href: "/dashboard/customer/packages",
    icon: UtensilsCrossed,
  },
];

function ProfileSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading profile" aria-busy="true">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <Skeleton className="size-18 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
      </div>
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function CustomerProfile() {
  const { data: session, isPending } = useSession();
  const { state: bookingsState, refresh } = useBookings("customer");
  const user = session?.user;
  const phone = (user as { phone?: string | null } | undefined)?.phone;
  const accountCreatedAt = (
    user as { createdAt?: string | Date } | undefined
  )?.createdAt;

  if (isPending) {
    return <ProfileSkeleton />;
  }

  const bookings =
    bookingsState.status === "success" ? bookingsState.bookings : [];
  const pendingCount = bookings.filter(
    (booking) => booking.status === "Pending",
  ).length;
  const upcomingCount = bookings.filter((booking) =>
    ACTIVE_EVENT_STATUSES.has(booking.status),
  ).length;
  const completedCount = bookings.filter(
    (booking) => booking.status === "Completed",
  ).length;
  const paidTotal = bookings
    .filter((booking) => booking.paymentStatus === "Paid")
    .reduce(
      (sum, booking) =>
        sum + (Number.isFinite(booking.totalAmount) ? booking.totalAmount : 0),
      0,
    );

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
                {user?.name ?? "CaterPro customer"}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                Customer
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Mail className="size-4" aria-hidden="true" />
              {user?.email ?? "No email available"}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Plan events and keep every catering request, confirmation, and
              payment in one place.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="customer-booking-summary-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="customer-booking-summary-heading"
              className="font-heading text-xl font-semibold text-foreground"
            >
              Booking summary
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A snapshot of your catering activity across the customer
              workspace.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/customer/bookings">
              View bookings
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {bookingsState.status === "loading" && (
          <div
            className="mt-4 grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Loading booking summary"
            aria-busy="true"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-36 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {bookingsState.status === "error" && (
          <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <p>
              We couldn&apos;t load your booking summary right now.{" "}
              {bookingsState.message}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Try again
            </Button>
          </div>
        )}

        {bookingsState.status === "success" && (
          <div className="mt-4 grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total bookings"
              value={formatNumber(bookings.length)}
              description="All catering requests on your account."
              icon={CalendarCheck}
              href="/dashboard/customer/bookings"
            />
            <StatCard
              title="Pending requests"
              value={formatNumber(pendingCount)}
              description="Waiting for a caterer to respond."
              icon={Clock}
              tone="warning"
              href="/dashboard/customer/bookings"
            />
            <StatCard
              title="Upcoming events"
              value={formatNumber(upcomingCount)}
              description={`${formatNumber(completedCount)} completed event${completedCount === 1 ? "" : "s"}.`}
              icon={CheckCircle2}
              tone="primary"
              href="/dashboard/customer/bookings"
            />
            <StatCard
              title="Total paid"
              value={formatCurrency(paidTotal)}
              description="Payments settled for completed events."
              icon={Wallet}
              tone="success"
              href="/dashboard/customer/bookings"
            />
          </div>
        )}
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
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="size-3.5" aria-hidden="true" />
                Phone number
              </dt>
              <dd className="text-right font-medium text-foreground">
                {phone || "Not provided"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-3">
              <dt className="text-muted-foreground">Workspace role</dt>
              <dd className="text-right font-medium text-foreground">
                Customer
              </dd>
            </div>
            {accountCreatedAt && (
              <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-3">
                <dt className="text-muted-foreground">Member since</dt>
                <dd className="text-right font-medium text-foreground">
                  {formatDate(accountCreatedAt)}
                </dd>
              </div>
            )}
            <div className="flex items-start justify-between gap-4">
              <dt className="text-muted-foreground">Account ID</dt>
              <dd className="max-w-44 truncate text-right font-mono text-xs text-muted-foreground">
                {user?.id ?? "—"}
              </dd>
            </div>
          </dl>

          <p className="mt-5 rounded-xl border border-border bg-background/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
            Your name, email, phone number, and sign-in method are managed by
            your CaterPro account. Profile editing endpoints are not available
            on the server yet.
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
            {shortcuts.map(({ label, description, href, icon: Icon }) => (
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
              <Link href="/dashboard/customer">Back to overview</Link>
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
