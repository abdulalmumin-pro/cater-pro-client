import type {
  Booking,
  BookingStatus,
  Category,
  ManagerProfile,
  Package as CateringPackage,
  PaymentStatus,
  Role,
} from "@/types";

export interface AdminManager {
  id: string;
  userId?: string;
  profileId?: string;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  businessName?: string;
  businessDescription?: string;
  address?: string;
  city?: string;
  area?: string;
  website?: string;
  role: "manager";
  isActive: boolean;
  accountLinked: boolean;
  packageCount: number;
  activePackageCount: number;
  bookingCount: number;
  paidRevenue: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminManagerDetails {
  manager: AdminManager;
  packages: AdminPackage[];
  bookings: AdminBooking[];
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  bookingCount: number;
  paidTotal: number;
  lastBookingAt?: string;
}

export interface AdminPackage extends CateringPackage {
  managerName?: string;
  categoryName?: string;
  bookingCount: number;
  manager?: ManagerProfile | null;
  category?: Pick<Category, "_id" | "name" | "slug"> | null;
}

export interface AdminBooking extends Booking {
  customerName?: string;
  customerEmail?: string;
  managerName?: string;
  managerBusinessName?: string;
  packageName?: string;
  transactionId?: string;
  paymentMethod?: string;
  bookingId?: string;
}

export interface AdminTransaction extends AdminBooking {
  transactionId: string;
  paymentMethod: string;
  bookingId: string;
}

export interface AdminOverviewStats {
  paidRevenue: number;
  paidBookings: number;
  totalBookings: number;
  pendingBookings: number;
  activeBookings: number;
  completedBookings: number;
  totalCustomers: number;
  totalManagers: number;
  activeManagers: number;
  totalPackages: number;
  activePackages: number;
  totalCategories: number;
  awaitingPaymentCount: number;
  awaitingPaymentAmount: number;
}

export interface AdminMonthlyPoint {
  key: string;
  label: string;
  fullLabel: string;
  revenue: number;
  bookings: number;
}

export interface AdminStatusDatum {
  status: BookingStatus;
  count: number;
}

export interface AdminPaymentDatum {
  status: PaymentStatus;
  count: number;
  amount: number;
}

export interface AdminTopPackage {
  packageId: string;
  name: string;
  bookings: number;
  revenue: number;
}

export interface AdminOverviewData {
  stats: AdminOverviewStats;
  monthly: AdminMonthlyPoint[];
  statusData: AdminStatusDatum[];
  paymentData: AdminPaymentDatum[];
  recentBookings: AdminBooking[];
  topPackages: AdminTopPackage[];
}

export interface AdminPackagesResponse {
  data: AdminPackage[];
  categories: Category[];
}

export interface AdminManagersResponse {
  data: AdminManager[];
}

export interface AdminManagerDetailsResponse {
  data: AdminManagerDetails;
}

export interface AdminCustomersResponse {
  data: AdminCustomer[];
}

export interface AdminBookingsResponse {
  data: AdminBooking[];
}

export interface AdminTransactionsResponse {
  data: AdminTransaction[];
}
