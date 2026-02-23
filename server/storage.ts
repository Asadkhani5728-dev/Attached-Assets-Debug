import { type User, type InsertUser, type Service, type InsertService, type Booking, type InsertBooking, type Review, type InsertReview } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;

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

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private services: Map<string, Service> = new Map();
  private bookings: Map<string, Booking> = new Map();
  private reviews: Map<string, Review> = new Map();

  async getUser(id: string): Promise<User | undefined> { return this.users.get(id); }
  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.username === username);
  }
  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.email === email);
  }
  async createUser(data: InsertUser): Promise<User> {
    const user: User = { id: randomUUID(), rating: 0, reviewCount: 0, verified: false, avatar: null, bio: null, location: null, phone: null, createdAt: new Date().toISOString(), ...data };
    this.users.set(user.id, user);
    return user;
  }
  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, ...data };
    this.users.set(id, updated);
    return updated;
  }

  async getServices(filters?: { category?: string; search?: string; minPrice?: number; maxPrice?: number; minRating?: number }): Promise<Service[]> {
    let list = Array.from(this.services.values()).filter(s => s.available);
    if (filters?.category && filters.category !== "all") list = list.filter(s => s.category === filters.category);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(s => s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q) || s.category.toLowerCase().includes(q));
    }
    if (filters?.minPrice != null) list = list.filter(s => s.price >= filters.minPrice!);
    if (filters?.maxPrice != null) list = list.filter(s => s.price <= filters.maxPrice!);
    if (filters?.minRating != null) list = list.filter(s => (s.rating ?? 0) >= filters.minRating!);
    return list;
  }
  async getService(id: string): Promise<Service | undefined> { return this.services.get(id); }
  async getServicesByProvider(providerId: string): Promise<Service[]> {
    return Array.from(this.services.values()).filter(s => s.providerId === providerId);
  }
  async createService(data: InsertService): Promise<Service> {
    const service: Service = { id: randomUUID(), rating: 0, reviewCount: 0, available: true, image: null, tags: [], createdAt: new Date().toISOString(), ...data };
    this.services.set(service.id, service);
    return service;
  }
  async updateService(id: string, data: Partial<Service>): Promise<Service | undefined> {
    const s = this.services.get(id);
    if (!s) return undefined;
    const updated = { ...s, ...data };
    this.services.set(id, updated);
    return updated;
  }
  async deleteService(id: string): Promise<void> { this.services.delete(id); }

  async getBookings(userId: string, role: string): Promise<Booking[]> {
    return Array.from(this.bookings.values()).filter(b => role === "provider" ? b.providerId === userId : b.customerId === userId);
  }
  async getBooking(id: string): Promise<Booking | undefined> { return this.bookings.get(id); }
  async createBooking(data: InsertBooking): Promise<Booking> {
    const booking: Booking = { id: randomUUID(), notes: null, createdAt: new Date().toISOString(), ...data };
    this.bookings.set(booking.id, booking);
    return booking;
  }
  async updateBookingStatus(id: string, status: string): Promise<Booking | undefined> {
    const b = this.bookings.get(id);
    if (!b) return undefined;
    const updated = { ...b, status };
    this.bookings.set(id, updated);
    return updated;
  }

  async getReviewsByService(serviceId: string): Promise<Review[]> {
    return Array.from(this.reviews.values()).filter(r => r.serviceId === serviceId);
  }
  async getReviewsByProvider(providerId: string): Promise<Review[]> {
    return Array.from(this.reviews.values()).filter(r => r.providerId === providerId);
  }
  async createReview(data: InsertReview): Promise<Review> {
    const review: Review = { id: randomUUID(), helpful: 0, customerAvatar: null, createdAt: new Date().toISOString(), ...data };
    this.reviews.set(review.id, review);
    const svcReviews = await this.getReviewsByService(data.serviceId);
    const avg = svcReviews.reduce((sum, r) => sum + r.rating, 0) / svcReviews.length;
    await this.updateService(data.serviceId, { rating: Math.round(avg * 10) / 10, reviewCount: svcReviews.length });
    return review;
  }

  async seed() {
    if (this.users.size > 0) return;

    const providers: User[] = [
      { id: "p1", username: "marcus_fix", password: "hashed", fullName: "Marcus Johnson", email: "marcus@skillserv.com", role: "provider", avatar: null, bio: "Licensed electrician with 12 years of experience. Specializing in residential and commercial wiring.", location: "Austin, TX", phone: "(512) 555-0101", rating: 4.9, reviewCount: 187, verified: true, createdAt: "2023-01-10T00:00:00Z" },
      { id: "p2", username: "sarah_sparkling", password: "hashed", fullName: "Sarah Chen", email: "sarah@skillserv.com", role: "provider", avatar: null, bio: "Professional cleaner and organizer. I treat your home like my own.", location: "Austin, TX", phone: "(512) 555-0102", rating: 4.8, reviewCount: 203, verified: true, createdAt: "2023-02-15T00:00:00Z" },
      { id: "p3", username: "mike_plumb", password: "hashed", fullName: "Mike Rodriguez", email: "mike@skillserv.com", role: "provider", avatar: null, bio: "Master plumber. No job too big or small. Emergency service available 24/7.", location: "Austin, TX", phone: "(512) 555-0103", rating: 4.7, reviewCount: 142, verified: true, createdAt: "2023-03-01T00:00:00Z" },
      { id: "p4", username: "lisa_movers", password: "hashed", fullName: "Lisa Thompson", email: "lisa@skillserv.com", role: "provider", avatar: null, bio: "Professional moving service. Fast, careful, and affordable.", location: "Austin, TX", phone: "(512) 555-0104", rating: 4.8, reviewCount: 95, verified: true, createdAt: "2023-04-20T00:00:00Z" },
    ];
    providers.forEach(p => this.users.set(p.id, p));

    const customers: User[] = [
      { id: "c1", username: "alex_user", password: "hashed", fullName: "Alex Rivera", email: "alex@example.com", role: "customer", avatar: null, bio: null, location: "Austin, TX", phone: null, rating: 0, reviewCount: 0, verified: false, createdAt: "2024-01-05T00:00:00Z" },
      { id: "c2", username: "jordan_user", password: "hashed", fullName: "Jordan Kim", email: "jordan@example.com", role: "customer", avatar: null, bio: null, location: "Austin, TX", phone: null, rating: 0, reviewCount: 0, verified: false, createdAt: "2024-02-10T00:00:00Z" },
    ];
    customers.forEach(c => this.users.set(c.id, c));

    const svcs: Service[] = [
      { id: "s1", providerId: "p2", title: "Deep House Cleaning", description: "Thorough top-to-bottom cleaning of your entire home. Includes all rooms, bathrooms, kitchen, and common areas. Eco-friendly products used.", category: "cleaning", price: 120, priceUnit: "fixed", image: "/service_cleaning.jpg", location: "Austin, TX", rating: 4.9, reviewCount: 78, available: true, tags: ["eco-friendly", "insured", "background-checked"], createdAt: "2023-05-01T00:00:00Z" },
      { id: "s2", providerId: "p1", title: "Electrical Panel Upgrade", description: "Safe and certified upgrade of your home's electrical panel. Bring your home up to code and increase capacity for modern appliances.", category: "electrical", price: 350, priceUnit: "fixed", image: "/service_electrical.jpg", location: "Austin, TX", rating: 4.8, reviewCount: 45, available: true, tags: ["licensed", "certified", "insured"], createdAt: "2023-05-10T00:00:00Z" },
      { id: "s3", providerId: "p3", title: "Pipe Repair & Leak Fix", description: "Fast diagnosis and repair of leaky pipes, drains, and fixtures. Emergency service available. Satisfaction guaranteed.", category: "plumbing", price: 85, priceUnit: "hour", image: "/service_plumbing.jpg", location: "Austin, TX", rating: 4.7, reviewCount: 62, available: true, tags: ["emergency-service", "licensed", "warranty"], createdAt: "2023-05-15T00:00:00Z" },
      { id: "s4", providerId: "p4", title: "Local Moving Help", description: "Professional moving assistance for apartments, houses, and offices. We handle packing, loading, transport, and unloading with care.", category: "moving", price: 90, priceUnit: "hour", image: "/service_moving.jpg", location: "Austin, TX", rating: 4.8, reviewCount: 41, available: true, tags: ["fully-insured", "2-person-team", "truck-included"], createdAt: "2023-05-20T00:00:00Z" },
      { id: "s5", providerId: "p2", title: "Furniture Assembly", description: "Expert assembly of all furniture brands including IKEA, Wayfair, and more. Bring your own furniture or we can pick it up.", category: "assembly", price: 75, priceUnit: "fixed", image: "/service_furniture.jpg", location: "Austin, TX", rating: 4.6, reviewCount: 33, available: true, tags: ["all-brands", "fast", "guaranteed"], createdAt: "2023-06-01T00:00:00Z" },
      { id: "s6", providerId: "p1", title: "TV Mounting & Setup", description: "Professional TV wall mounting for any size screen. Includes cable management, level mounting, and full AV setup.", category: "tv-mounting", price: 95, priceUnit: "fixed", image: "/service_tv.jpg", location: "Austin, TX", rating: 4.9, reviewCount: 57, available: true, tags: ["any-size", "cable-management", "av-setup"], createdAt: "2023-06-10T00:00:00Z" },
      { id: "s7", providerId: "p3", title: "Water Heater Installation", description: "Install or replace your water heater quickly and safely. All brands and types supported. Permits handled if needed.", category: "plumbing", price: 280, priceUnit: "fixed", image: "/service_plumbing.jpg", location: "Austin, TX", rating: 4.7, reviewCount: 28, available: true, tags: ["all-brands", "permit-included", "warranty"], createdAt: "2023-06-15T00:00:00Z" },
      { id: "s8", providerId: "p2", title: "Regular House Cleaning", description: "Weekly or bi-weekly cleaning service to keep your home spotless. Customizable checklist. Same cleaner every visit.", category: "cleaning", price: 80, priceUnit: "fixed", image: "/service_cleaning.jpg", location: "Austin, TX", rating: 4.8, reviewCount: 92, available: true, tags: ["recurring", "same-cleaner", "flexible-schedule"], createdAt: "2023-07-01T00:00:00Z" },
    ];
    svcs.forEach(s => this.services.set(s.id, s));

    const revs: Review[] = [
      { id: "r1", serviceId: "s1", bookingId: "b1", customerId: "c1", providerId: "p2", rating: 5, comment: "Sarah did an absolutely incredible job! My apartment looks brand new. She was punctual, professional, and very thorough.", customerName: "Alex R.", customerAvatar: null, helpful: 12, createdAt: "2024-01-20T00:00:00Z" },
      { id: "r2", serviceId: "s1", bookingId: "b2", customerId: "c2", providerId: "p2", rating: 5, comment: "Best cleaning service I've ever used. The team was amazing and the results were perfect. Highly recommend!", customerName: "Jordan K.", customerAvatar: null, helpful: 8, createdAt: "2024-02-15T00:00:00Z" },
      { id: "r3", serviceId: "s2", bookingId: "b3", customerId: "c1", providerId: "p1", rating: 5, comment: "Marcus is a true professional. He upgraded our electrical panel efficiently and explained everything clearly. Very trustworthy.", customerName: "Alex R.", customerAvatar: null, helpful: 15, createdAt: "2024-01-25T00:00:00Z" },
      { id: "r4", serviceId: "s3", bookingId: "b4", customerId: "c2", providerId: "p3", rating: 4, comment: "Mike fixed our leaking pipe within hours of calling. Great emergency response. Would definitely hire again.", customerName: "Jordan K.", customerAvatar: null, helpful: 6, createdAt: "2024-02-28T00:00:00Z" },
      { id: "r5", serviceId: "s4", bookingId: "b5", customerId: "c1", providerId: "p4", rating: 5, comment: "Lisa's team was incredible. They moved our entire 3-bedroom house in one day without a single scratch. Worth every penny.", customerName: "Alex R.", customerAvatar: null, helpful: 20, createdAt: "2024-03-05T00:00:00Z" },
      { id: "r6", serviceId: "s6", bookingId: "b6", customerId: "c2", providerId: "p1", rating: 5, comment: "Perfect TV mounting. Marcus hid all the cables and the setup looks amazing. Super clean work.", customerName: "Jordan K.", customerAvatar: null, helpful: 9, createdAt: "2024-03-10T00:00:00Z" },
    ];
    revs.forEach(r => this.reviews.set(r.id, r));

    const bks: Booking[] = [
      { id: "b1", serviceId: "s1", customerId: "c1", providerId: "p2", status: "completed", scheduledDate: "2024-01-20", scheduledTime: "10:00", notes: "Please focus on kitchen and bathrooms", totalPrice: 120, address: "123 Main St, Austin, TX", createdAt: "2024-01-15T00:00:00Z" },
      { id: "b2", serviceId: "s1", customerId: "c2", providerId: "p2", status: "completed", scheduledDate: "2024-02-15", scheduledTime: "09:00", notes: null, totalPrice: 120, address: "456 Oak Ave, Austin, TX", createdAt: "2024-02-10T00:00:00Z" },
      { id: "b3", serviceId: "s2", customerId: "c1", providerId: "p1", status: "completed", scheduledDate: "2024-01-25", scheduledTime: "14:00", notes: "Panel in garage", totalPrice: 350, address: "123 Main St, Austin, TX", createdAt: "2024-01-20T00:00:00Z" },
      { id: "b4", serviceId: "s3", customerId: "c2", providerId: "p3", status: "completed", scheduledDate: "2024-02-28", scheduledTime: "08:00", notes: "Leaking under kitchen sink", totalPrice: 170, address: "456 Oak Ave, Austin, TX", createdAt: "2024-02-27T00:00:00Z" },
      { id: "b5", serviceId: "s4", customerId: "c1", providerId: "p4", status: "completed", scheduledDate: "2024-03-05", scheduledTime: "08:00", notes: "3BR house, 2nd floor elevator", totalPrice: 360, address: "789 Pine St, Austin, TX", createdAt: "2024-03-01T00:00:00Z" },
      { id: "b6", serviceId: "s6", customerId: "c2", providerId: "p1", status: "completed", scheduledDate: "2024-03-10", scheduledTime: "13:00", notes: "65 inch TV", totalPrice: 95, address: "456 Oak Ave, Austin, TX", createdAt: "2024-03-08T00:00:00Z" },
    ];
    bks.forEach(b => this.bookings.set(b.id, b));
  }
}

export const storage = new MemStorage();
storage.seed();
