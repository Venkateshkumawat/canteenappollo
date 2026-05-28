/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'doctor' | 'patient' | 'staff' | 'visitor' | 'kitchen' | 'delivery';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  avatar?: string;
  email?: string;
  phoneNumber?: string;
  wardNumber?: string;
  roomNumber?: string;
  patientId?: string;
  walletBalance?: number;
}

export interface Patient {
  id: string; // matches patientId, e.g., P101
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  ward: string;
  room: string;
  admissionDate: string;
  diseaseType: string;
  dietRestrictions: string[]; // e.g. ["Diabetes", "Laic", "Liquid Only", "Low Sodium"]
  approvedMeals: string[]; // food item IDs approved by Doctor
  restrictedMeals: string[]; // explicitly banned item food IDs
}

export interface Doctor {
  id: string; // ID, e.g. Doc01
  name: string;
  specialization: string;
  department: string;
  phone: string;
  email: string;
}

export interface FoodItem {
  id: string;
  name: string;
  displayName: string;
  calories: number;
  protein: number; // in grams
  carbs: number; // in grams
  fat: number; // in grams
  sodium: number; // in mg -> important for BP/cardiac
  sugar: number; // in grams -> important for diabetic
  price: number;
  category: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks' | 'Beverages' | 'Diet Meals' | 'ICU Meals';
  timings: ('Breakfast' | 'Lunch' | 'Dinner' | 'Snacks' | 'All')[];
  isVeg: boolean;
  typeTags: ('Jain' | 'Diabetic' | 'ICU' | 'Liquid' | 'Low Sodium' | 'Heart Healthy' | 'High Protein' | 'General')[];
  available: boolean;
  imageUrl?: string;
}

export interface DietPlan {
  id: string;
  patientId: string;
  doctorId: string;
  restrictions: string[];
  approvalNotes: string;
  assignedMealIds: string[];
  status: 'Approved' | 'Pending' | 'Flagged';
  updatedAt: string;
}

export interface OrderItem {
  foodId: string;
  name: string;
  quantity: number;
  price: number;
}

export type OrderStatus = 'Pending' | 'Accepted' | 'Preparing' | 'Out for delivery' | 'Delivered' | 'Cancelled';

export interface Order {
  id: string;
  userRole: UserRole;
  userId: string; // username or user id
  fullName: string;
  patientId?: string; // if ordered for/by a patient
  patientName?: string;
  wardNumber?: string;
  roomNumber?: string;
  items: OrderItem[];
  totalPrice: number;
  paymentMethod: 'UPI' | 'Card' | 'Cash' | 'Hospital Wallet';
  paymentStatus: 'Paid' | 'Pending' | 'Failed';
  orderStatus: OrderStatus;
  estimatedDeliveryTime?: string; // string representing time
  createdAt: string;
  notes?: string;
  token?: string; // QR token for visitor pickup or ward delivery
  otpVerification?: string; // standard OTP for delivery confirmation
}

export interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  unit: string;
  minimumRequired: number; // for stock alerts
  expiryDate: string;
  vendor: string;
  lastUpdated: string;
}

export interface Feedback {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  rating: number; // 1-5
  comments: string;
  category: 'Food Quality' | 'Delivery Speed' | 'Hygiene' | 'Diet Customization' | 'Other';
  ticketStatus: 'Open' | 'Resolved';
  createdAt: string;
}

export interface DeliveryTracking {
  orderId: string;
  deliveryAgentId: string;
  deliveryAgentName: string;
  deliveryAgentPhone: string;
  status: 'Draft' | 'Assigned' | 'PickedUp' | 'Delivered';
  locationProgress: number; // 0 (Kitchen) to 100 (Dispatched/At Room)
  otpVerified: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  details: string;
}
