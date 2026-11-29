export type BikeType = 'CITY' | 'MOUNTAIN' | 'ELECTRIC';
export type BikeStatus = 'AVAILABLE' | 'MAINTENANCE';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type Role = 'USER' | 'ADMIN';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  createdAt?: string;
}

export interface Bike {
  id: number;
  name: string;
  type: BikeType;
  description: string;
  pricePerHour: number;
  pricePerDay: number;
  colorOptions: string[];
  modelUrl?: string;
  imageUrl?: string;
  status: BikeStatus;
  specs: Record<string, string>;
  accentColor?: string;
  variant?: 'city' | 'mountain' | 'electric';
}

export interface Booking {
  id: number;
  user?: User;
  bike: Bike;
  startTime: string;
  endTime: string;
  totalPrice: number;
  status: BookingStatus;
  createdAt?: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface AdminStats {
  totalBikes: number;
  activeRentals: number;
  totalBookings: number;
  revenue: number;
}

export interface ApiErrorShape {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
}
