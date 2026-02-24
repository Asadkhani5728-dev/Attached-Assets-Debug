import { type User, type InsertUser, type Service, type InsertService, type Booking, type InsertBooking, type Review, type InsertReview } from "@shared/schema";
import { SupabaseStorage } from "./supabase-storage";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;

  getServices(filters?: { category?: string; search?: string; minPrice?: number; maxPrice?: number; minRating?: number }): Promise<Service[]>;
  getService(id: string): Promise<Service | undefined>;
  getServicesByProvider(providerId: string): Promise<Service[]>;
  createService(service: InsertService): Promise<Service>;
  updateService(id: string, data: Partial<Service>): Promise<Service | undefined>;
  deleteService(id: string): Promise<void>;

  getBookings(userId: string, role: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  updateBookingStatus(id: string, status: string): Promise<Booking | undefined>;

  getReviewsByService(serviceId: string): Promise<Review[]>;
  getReviewsByProvider(providerId: string): Promise<Review[]>;
  createReview(review: InsertReview): Promise<Review>;
}

const supabaseStorage = new SupabaseStorage();
supabaseStorage.seed().catch(err => console.error("Seed error:", err));
supabaseStorage.ensureAdmin().catch(err => console.error("Admin init error:", err));

export const storage: IStorage = supabaseStorage;
