import { type User, type InsertUser, type Service, type InsertService, type Booking, type InsertBooking, type Review, type InsertReview } from "@shared/schema";
import { SupabaseStorage } from "./supabase-storage";
import { platformData, type ProviderMetadata, type JobProof, type Promotion } from "./platform-data";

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
  updateBooking(id: string, updates: Partial<Booking>): Promise<Booking | undefined>;

  // Platform Data methods
  getProviderMeta(providerId: string): Promise<ProviderMetadata | undefined>;
  updateProviderMeta(providerId: string, updates: Partial<ProviderMetadata>): Promise<ProviderMetadata>;
  createJobProof(proof: JobProof): Promise<JobProof>;
  getJobProof(bookingId: string): Promise<JobProof | undefined>;
  createPromotion(promo: Promotion): Promise<Promotion>;
  getActivePromotions(): Promise<Promotion[]>;
  getAllPromotions(): Promise<Promotion[]>;
  updatePromotionStatus(promoId: string, status: "pending_payment" | "active" | "expired"): Promise<Promotion | undefined>;
  getAllProviderMeta(): Promise<ProviderMetadata[]>;
}

const supabaseStorage = new SupabaseStorage();

// Wrap the storage to include platform data methods
const storageProxy: IStorage = {
  getUser: (id) => supabaseStorage.getUser(id),
  getUserByUsername: (username) => supabaseStorage.getUserByUsername(username),
  getUserByEmail: (email) => supabaseStorage.getUserByEmail(email),
  createUser: (user) => supabaseStorage.createUser(user),
  updateUser: (id, data) => supabaseStorage.updateUser(id, data),
  getAllUsers: () => supabaseStorage.getAllUsers(),
  getServices: (filters) => supabaseStorage.getServices(filters),
  getService: (id) => supabaseStorage.getService(id),
  getServicesByProvider: (providerId) => supabaseStorage.getServicesByProvider(providerId),
  createService: (service) => supabaseStorage.createService(service),
  updateService: (id, data) => supabaseStorage.updateService(id, data),
  deleteService: (id) => supabaseStorage.deleteService(id),
  getBookings: (userId, role) => supabaseStorage.getBookings(userId, role),
  getBooking: (id) => supabaseStorage.getBooking(id),
  createBooking: (booking) => supabaseStorage.createBooking(booking),
  updateBookingStatus: (id, status) => supabaseStorage.updateBookingStatus(id, status),
  getReviewsByService: (serviceId) => supabaseStorage.getReviewsByService(serviceId),
  getReviewsByProvider: (providerId) => supabaseStorage.getReviewsByProvider(providerId),
  createReview: (review) => supabaseStorage.createReview(review),
  updateBooking: (id, updates) => supabaseStorage.updateBooking(id, updates),
  getProviderMeta: (id) => platformData.getProviderMeta(id),
  updateProviderMeta: (id, updates) => platformData.updateProviderMeta(id, updates),
  createJobProof: (proof) => platformData.createJobProof(proof),
  getJobProof: (id) => platformData.getJobProof(id),
  createPromotion: (promo) => platformData.createPromotion(promo),
  getActivePromotions: () => platformData.getActivePromotions(),
  getAllPromotions: () => platformData.getAllPromotions(),
  updatePromotionStatus: (id, status) => platformData.updatePromotionStatus(id, status),
  getAllProviderMeta: () => platformData.getAllProviderMeta(),
};

// Initialize platform data
platformData.init().then(async () => {
  // Seed provider meta for initial providers
  const providers = [
    "11111111-0000-0000-0000-000000000001",
    "11111111-0000-0000-0000-000000000002",
    "11111111-0000-0000-0000-000000000003",
    "11111111-0000-0000-0000-000000000004"
  ];
  
  const seedCities = ["Lahore", "Karachi", "Islamabad", "Rawalpindi"];
  for (let i = 0; i < providers.length; i++) {
    const id = providers[i];
    const seedCity = seedCities[i];
    try {
      const meta = await platformData.getProviderMeta(id);
      if (!meta) {
        await platformData.updateProviderMeta(id, {
          verificationStatus: "approved",
          registrationFeePaid: true,
          city: seedCity,
          matchScore: 85
        });
      } else if (meta.verificationStatus !== "approved" || !meta.city || meta.city === "Austin, TX") {
        await platformData.updateProviderMeta(id, {
          verificationStatus: "approved",
          registrationFeePaid: true,
          city: meta.city && meta.city !== "Austin, TX" ? meta.city : seedCity,
          latitude: null,
          longitude: null,
        });
      }
    } catch (e) {
      console.error(`Error seeding meta for ${id}:`, e);
    }
  }
}).catch(err => console.error("Platform data init error:", err));

supabaseStorage.seed().catch(err => console.error("Seed error:", err));
supabaseStorage.ensureAdmin().catch(err => console.error("Admin init error:", err));

export const storage: IStorage = storageProxy;
