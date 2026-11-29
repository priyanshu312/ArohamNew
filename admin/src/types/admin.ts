export interface AdminUser {
  id: string;
  mobile: string;
  mobileNumber?: string;
  name: string;
  role?: "SUPER_ADMIN" | "ADMIN";
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  subtitle?: string;
  category: string;
  price: number; // in ₹
  originalPrice?: number; // in ₹
  img: string;
  // Gallery photos for the storefront, images[0] === img. Empty means "one photo".
  images: string[];
  description: string;
  weight: string;
  size: string;
  stock?: number;
}

export interface User {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  gender: string;
  dob: string;
  status: "ACTIVE" | "BLOCKED";
  createdAt: string;
}

export interface Astrologer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  title: string;
  experienceYears: number;
  specialties: string[];
  languages: string[];
  rating: number;
  status: "ACTIVE" | "BLOCKED";
  isOnline: boolean;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "flat" | "fixed_total";
  value: number; // percent, or ₹ for flat
  minimumOrder: number | null; // in ₹
  expiryDate: string | null;
  label: string;
  isActive: boolean;
  firstOrderOnly: boolean; // refused to customers who already have a kept order
  createdAt: string;
  uses: number; // paid orders that used it
  discountGiven: number; // in ₹
  revenue: number; // in ₹, what those orders paid
  lastUsedAt: string | null;
}
