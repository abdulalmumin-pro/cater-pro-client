import type { BookingStatus, PaymentStatus } from "@/types";

export interface StatsMonthlyRevenuePoint {
  month: string;
  revenue: number;
}

export interface StatsBookingStatusCount {
  status: BookingStatus;
  count: number;
}

export interface StatsPopularPackage {
  packageId: string;
  name: string;
  bookings: number;
  revenue: number;
}

export interface StatsAwaitingPaymentBooking {
  _id: string;
  customerId?: string;
  managerId?: string;
  packageName: string;
  eventType: string;
  eventDate?: string;
  guestCount: number;
  totalAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  createdAt?: string;
}

export interface StatsAwaitingPaymentSummary {
  count: number;
  totalAmount: number;
  bookings: StatsAwaitingPaymentBooking[];
}

export interface CustomerStats {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  totalPaid: number;
}

export interface ManagerStats {
  totalPackages: number;
  totalBookings: number;
  totalRequests: number;
  confirmedBookings: number;
  completedBookings: number;
  totalRevenue: number;
  successfulTransactions: number;
  bookingStatusDistribution: StatsBookingStatusCount[];
  monthlyRevenue: StatsMonthlyRevenuePoint[];
  topPackages: StatsPopularPackage[];
  awaitingPayment: StatsAwaitingPaymentSummary;
}

export interface AdminStats {
  totalCustomers: number;
  totalManagers: number;
  totalPackages: number;
  totalBookings: number;
  completedEvents: number;
  totalRevenue: number;
  bookingStatusDistribution: StatsBookingStatusCount[];
  monthlyRevenue: StatsMonthlyRevenuePoint[];
  topPackages: StatsPopularPackage[];
  awaitingPayment: StatsAwaitingPaymentSummary;
}
