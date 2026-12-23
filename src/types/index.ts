export type Role = "customer" | "manager" | "admin";

export const BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Rejected",
  "Cancelled",
  "Preparation",
  "In Progress",
  "Completed",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "Unpaid",
  "Pending",
  "Paid",
  "Failed",
  "Refunded",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const FOOD_CATEGORIES = [
  "Main Course",
  "Appetizer",
  "Dessert",
  "Beverage",
  "Other",
] as const;

export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  total?: number;
  page?: number;
  totalPages?: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MenuItem {
  _id?: string;
  name: string;
  description: string;
  foodCategory: FoodCategory | string;
  image?: string;
}

export interface Package {
  _id: string;
  managerId: string;
  name: string;
  description: string;
  categoryId: string;
  image?: string;
  pricePerPerson: number;
  minGuests: number;
  additionalInfo?: string;
  isActive: boolean;
  isFeatured: boolean;
  isDeleted?: boolean;
  menuItems: MenuItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ManagerProfile {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  image?: string;
  avatar?: string;
  businessName?: string;
  businessDescription?: string;
  address?: string;
  city?: string;
  area?: string;
  website?: string;
  businessImage?: string;
  role?: string;
}

export interface PackageDetail extends Package {
  manager?: ManagerProfile | null;
}

export interface BookingPackageSnapshot {
  packageId: string;
  managerId: string;
  name: string;
  description: string;
  image?: string;
  categoryId: string;
  pricePerPerson: number;
  minGuests: number;
  additionalInfo?: string;
  menuItems: MenuItem[];
}

export interface PaymentRecord {
  _id?: string;
  bookingId?: string;
  managerId?: string;
  amount: number;
  method: string;
  status: PaymentStatus;
  transactionId?: string;
  paidAt?: string;
  createdAt?: string;
}

export interface Booking {
  _id: string;
  customerId: string;
  managerId: string;
  packageId?: string;
  packageSnapshot?: BookingPackageSnapshot;
  eventType: string;
  eventDate: string;
  location: string;
  guestCount: number;
  specialInstructions?: string;
  totalAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentHistory?: PaymentRecord[];
  customerName?: string;
  customerEmail?: string;
  createdAt?: string;
  updatedAt?: string;
}
