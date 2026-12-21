import {
  Briefcase,
  CalendarCheck,
  CalendarDays,
  LayoutDashboard,
  Package,
  PackagePlus,
  ReceiptText,
  ShieldCheck,
  Tags,
  UserCog,
  UserRound,
  Users,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type DashboardRole = "customer" | "manager" | "admin";

export interface DashboardRoleConfig {
  label: string;
  workspaceLabel: string;
  description: string;
  homeHref: string;
  icon: LucideIcon;
}

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Match the pathname exactly. Used for role landing pages. */
  exact?: boolean;
}

export const DASHBOARD_ROLES: readonly DashboardRole[] = [
  "customer",
  "manager",
  "admin",
];

export const dashboardRoleConfig: Record<DashboardRole, DashboardRoleConfig> = {
  customer: {
    label: "Customer",
    workspaceLabel: "Customer workspace",
    description: "Plan events and keep every booking in one place.",
    homeHref: "/dashboard/customer",
    icon: UserRound,
  },
  manager: {
    label: "Manager",
    workspaceLabel: "Manager workspace",
    description: "Manage packages, bookings, events, and payments.",
    homeHref: "/dashboard/manager",
    icon: Briefcase,
  },
  admin: {
    label: "Admin",
    workspaceLabel: "Admin workspace",
    description: "Oversee users, packages, and platform activity.",
    homeHref: "/dashboard/admin",
    icon: ShieldCheck,
  },
};

export const dashboardNavItems: Record<DashboardRole, DashboardNavItem[]> = {
  customer: [
    {
      label: "Overview",
      href: "/dashboard/customer",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "My Bookings",
      href: "/dashboard/customer/bookings",
      icon: CalendarCheck,
    },
    {
      label: "Payments",
      href: "/dashboard/customer/payments",
      icon: Wallet,
    },
    {
      label: "Browse Packages",
      href: "/dashboard/customer/packages",
      icon: UtensilsCrossed,
    },
    {
      label: "Profile",
      href: "/dashboard/customer/profile",
      icon: UserRound,
    },
  ],
  manager: [
    {
      label: "Overview",
      href: "/dashboard/manager",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "My Packages",
      href: "/dashboard/manager/packages",
      icon: Package,
    },
    {
      label: "Create Package",
      href: "/dashboard/manager/packages/new",
      icon: PackagePlus,
      exact: true,
    },
    {
      label: "Bookings",
      href: "/dashboard/manager/bookings",
      icon: CalendarCheck,
    },
    {
      label: "Events",
      href: "/dashboard/manager/events",
      icon: CalendarDays,
    },
    {
      label: "Payments",
      href: "/dashboard/manager/payments",
      icon: Wallet,
    },
    {
      label: "Profile",
      href: "/dashboard/manager/profile",
      icon: UserRound,
    },
  ],
  admin: [
    {
      label: "Overview",
      href: "/dashboard/admin",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "Bookings",
      href: "/dashboard/admin/bookings",
      icon: CalendarCheck,
    },
    {
      label: "Packages",
      href: "/dashboard/admin/packages",
      icon: Package,
    },
    {
      label: "Categories",
      href: "/dashboard/admin/categories",
      icon: Tags,
    },
    {
      label: "Customers",
      href: "/dashboard/admin/customers",
      icon: Users,
    },
    {
      label: "Managers",
      href: "/dashboard/admin/managers",
      icon: UserCog,
    },
    {
      label: "Transactions",
      href: "/dashboard/admin/transactions",
      icon: ReceiptText,
    },
  ],
};

export function isDashboardRole(value: unknown): value is DashboardRole {
  return (
    value === "customer" || value === "manager" || value === "admin"
  );
}

export function normalizeDashboardRole(
  role?: string | null,
): DashboardRole {
  const normalized = role?.trim().toLowerCase();
  return isDashboardRole(normalized) ? normalized : "customer";
}

export function getDashboardNavItems(
  role: DashboardRole,
): DashboardNavItem[] {
  return dashboardNavItems[role];
}

export function getActiveDashboardNavItem(
  pathname: string,
  role: DashboardRole,
): DashboardNavItem | null {
  const matches = dashboardNavItems[role].filter((item) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  return (
    matches.sort((a, b) => b.href.length - a.href.length)[0] ?? null
  );
}
