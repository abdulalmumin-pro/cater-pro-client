"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Spinner } from "@/components/shared/Spinner";
import { signOut, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import {
  dashboardRoleConfig,
  type DashboardRole,
} from "./navigation";

interface HeaderProps {
  role: DashboardRole;
  title: string;
  mobileNavOpen: boolean;
  onOpenSidebar: () => void;
}

type OpenMenu = "notifications" | "account" | null;

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
}

function getInitialNotifications(role: DashboardRole): NotificationItem[] {
  if (role === "manager") {
    return [
      {
        id: "manager-welcome",
        title: "Welcome to your manager workspace",
        description:
          "Packages, booking requests, events, and payments will be managed from here.",
        time: "Just now",
        read: false,
      },
      {
        id: "manager-first-package",
        title: "Create your first package",
        description:
          "Add pricing, menu items, and event details to start receiving bookings.",
        time: "Today",
        read: false,
      },
    ];
  }

  if (role === "admin") {
    return [
      {
        id: "admin-welcome",
        title: "Welcome to the admin workspace",
        description:
          "Manage customers, managers, packages, and platform activity from here.",
        time: "Just now",
        read: false,
      },
      {
        id: "admin-review",
        title: "Platform setup is ready",
        description:
          "Bookings, categories, and transactions each have a dedicated page.",
        time: "Today",
        read: false,
      },
    ];
  }

  return [
    {
      id: "customer-welcome",
      title: "Welcome to your customer dashboard",
      description:
        "Bookings, package browsing, and profile settings will live here.",
      time: "Just now",
      read: false,
    },
    {
      id: "customer-plan",
      title: "Plan your next event",
      description:
        "Browse packages to compare menus and pricing for your guest count.",
      time: "Today",
      read: false,
    },
  ];
}

function getInitials(name?: string | null) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts.length === 0) return "U";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function UserAvatar({
  name,
  image,
  className,
}: {
  name?: string | null;
  image?: string | null;
  className?: string;
}) {
  if (image) {
    return (
      <Image
        src={image}
        alt={name ? `${name} profile picture` : "Profile picture"}
        width={36}
        height={36}
        unoptimized
        className={cn("size-9 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground",
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}

export function Header({
  role,
  title,
  mobileNavOpen,
  onOpenSidebar,
}: HeaderProps) {
  const roleConfig = dashboardRoleConfig[role];
  const { data: session } = useSession();
  const user = session?.user;

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    getInitialNotifications(role),
  );
  const [isSigningOut, setIsSigningOut] = useState(false);
  const menuAreaRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((item) => !item.read).length;

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!menuAreaRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  function toggleMenu(menu: Exclude<OpenMenu, null>) {
    setOpenMenu((current) => (current === menu ? null : menu));
  }

  function markAllRead() {
    setNotifications((items) =>
      items.map((item) => ({ ...item, read: true })),
    );
  }

  async function handleSignOut() {
    setOpenMenu(null);
    setIsSigningOut(true);
    try {
      const { error } = await signOut();
      if (error) {
        throw new Error(
          error.message || "Unable to sign out. Please try again.",
        );
      }
      toast.success("Signed out successfully.");
      window.location.replace("/login");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to sign out. Please try again.",
      );
      setIsSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/80 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open dashboard navigation"
          aria-controls="dashboard-mobile-sidebar"
          aria-expanded={mobileNavOpen}
          onClick={onOpenSidebar}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <p className="hidden text-[11px] font-semibold uppercase tracking-[0.16em] text-primary sm:block">
            {roleConfig.workspaceLabel}
          </p>
          <p className="truncate font-heading text-base font-semibold text-foreground sm:text-lg">
            {title}
          </p>
        </div>
      </div>

      <div
        ref={menuAreaRef}
        className="relative flex shrink-0 items-center gap-1.5 sm:gap-2"
      >
        <button
          type="button"
          aria-label={
            unreadCount > 0
              ? `Notifications (${unreadCount} unread)`
              : "Notifications"
          }
          aria-haspopup="dialog"
          aria-expanded={openMenu === "notifications"}
          aria-controls="dashboard-notifications"
          onClick={() => toggleMenu("notifications")}
          className="relative inline-flex size-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <Bell className="size-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-5 text-primary-foreground ring-2 ring-background">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          aria-label={`Open account menu${user?.name ? ` for ${user.name}` : ""}`}
          aria-haspopup="menu"
          aria-expanded={openMenu === "account"}
          aria-controls="dashboard-user-menu"
          onClick={() => toggleMenu("account")}
          className="flex items-center gap-2 rounded-full border border-border bg-card p-1 pr-1.5 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:pr-2.5"
        >
          <UserAvatar
            name={user?.name}
            image={user?.image}
            className="size-8"
          />
          <span className="hidden max-w-28 truncate font-medium text-foreground sm:inline">
            {user?.name ?? "Account"}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-150",
              openMenu === "account" && "rotate-180",
            )}
          />
        </button>

        {openMenu === "notifications" && (
          <div
            id="dashboard-notifications"
            role="dialog"
            aria-label="Notifications"
            className="absolute top-full right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2.5">
              <div>
                <p className="font-heading text-sm font-semibold text-foreground">
                  Notifications
                </p>
                <p className="text-xs text-muted-foreground">
                  {unreadCount > 0
                    ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`
                    : "You're all caught up"}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <CheckCheck className="size-3.5" aria-hidden="true" />
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto py-1">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex gap-3 rounded-xl px-3 py-2.5",
                    !item.read && "bg-accent/45",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      item.read ? "bg-border" : "bg-primary",
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-muted-foreground/80">
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {openMenu === "account" && (
          <div
            id="dashboard-user-menu"
            role="menu"
            aria-label="Account menu"
            className="absolute top-full right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 duration-150"
          >
            <div className="border-b border-border px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-foreground">
                {user?.name ?? "Account"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user?.email ?? "Signed in"}
              </p>
              <span className="mt-2 inline-flex rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-accent-foreground">
                {roleConfig.label}
              </span>
            </div>

            <div className="py-1">
              <Link
                href={roleConfig.homeHref}
                role="menuitem"
                onClick={() => setOpenMenu(null)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <LayoutDashboard
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Dashboard home
              </Link>
              <Link
                href={`/dashboard/${role}/profile`}
                role="menuitem"
                onClick={() => setOpenMenu(null)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <UserRound
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Profile
              </Link>
              <Link
                href="/"
                role="menuitem"
                onClick={() => setOpenMenu(null)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <Home
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Back to website
              </Link>
            </div>

            <div className="border-t border-border pt-1">
              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                disabled={isSigningOut}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40 disabled:pointer-events-none disabled:opacity-60"
              >
                {isSigningOut ? (
                  <Spinner size="sm" className="text-current" />
                ) : (
                  <LogOut className="size-4" aria-hidden="true" />
                )}
                {isSigningOut ? "Signing out..." : "Logout"}
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
