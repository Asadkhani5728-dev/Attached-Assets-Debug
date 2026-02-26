import { supabase } from "./supabase";
import { randomUUID } from "crypto";
import type { User, InsertUser, Service, InsertService, Booking, InsertBooking, Review, InsertReview } from "@shared/schema";
import type { IStorage } from "./storage";

// ─── Mappers: Supabase columns → App types ───────────────────────────────────

function mapProfile(row: any, decodedRole?: string): User {
  let role: string;
  if (decodedRole === "admin") {
    role = "admin";
  } else {
    role = row.is_provider ? "provider" : "customer";
  }
  return {
    id: row.id,
    username: row.email?.split("@")[0] ?? row.id,
    password: row.password ?? "hashed",
    fullName: row.full_name ?? "",
    email: row.email ?? "",
    role,
    avatar: row.avatar_url ?? null,
    bio: row.bio ?? null,
    location: row.location ?? null,
    phone: row.phone ?? null,
    rating: row.rating ?? 0,
    reviewCount: row.total_reviews ?? 0,
    verified: row.is_active && row.is_provider ? false : (row.is_active ?? false),
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

function mapService(row: any): Service {
  // Category is stored as first tag prefixed with "cat:" since category_id is a UUID FK
  const tags: string[] = row.tags ?? [];
  const catTag = tags.find((t: string) => t.startsWith("cat:"));
  const category = catTag ? catTag.replace("cat:", "") : "general";
  const displayTags = tags.filter((t: string) => !t.startsWith("cat:"));
  return {
    id: row.id,
    providerId: row.provider_id,
    title: row.title,
    description: row.description ?? "",
    category,
    price: row.base_price ?? 0,
    priceUnit: row.price_unit ?? "fixed",
    image: row.image_url ?? null,
    location: row.location_type ?? "Austin, TX",
    rating: row.rating ?? 0,
    reviewCount: row.review_count ?? 0,
    available: row.active ?? true,
    listingStatus: row.listing_status ?? "approved",
    tags: displayTags,
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

function mapBooking(row: any): Booking {
  const meta = row.metadata ?? {};
  const scheduledStart: string = row.scheduled_start ?? "";
  const datePart = scheduledStart.split("T")[0] ?? "";
  const timePart = scheduledStart.split("T")[1]?.substring(0, 5) ?? "";
  return {
    id: row.id,
    serviceId: row.service_id,
    customerId: row.customer_id,
    providerId: row.provider_id,
    status: row.status ?? "pending",
    scheduledDate: meta.scheduledDate ?? datePart,
    scheduledTime: meta.scheduledTime ?? timePart,
    notes: meta.notes ?? null,
    totalPrice: row.price ?? 0,
    address: meta.address ?? row.address ?? "",
    paymentMethod: meta.payment_method ?? row.payment_method ?? "cash",
    commissionAmount: meta.commission_amount ?? row.commission_amount ?? 0,
    commissionStatus: meta.commission_status ?? row.commission_status ?? "pending",
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

function mapReview(row: any): Review {
  // service_id and customer_name are encoded in the title field as "serviceId|customerName|helpful|comment"
  // Format: "ss:serviceId:customerName:helpful" as prefix in title
  let serviceId = "";
  let customerName = "";
  let helpful = 0;
  let comment = row.body ?? "";
  const title: string = row.title ?? "";
  if (title.startsWith("ss:")) {
    const parts = title.split("|");
    serviceId = parts[0]?.replace("ss:", "") ?? "";
    customerName = parts[1] ?? "";
    helpful = parseInt(parts[2] ?? "0", 10) || 0;
  } else {
    customerName = title;
  }
  return {
    id: row.id,
    serviceId,
    bookingId: row.booking_id ?? "",
    customerId: row.customer_id,
    providerId: row.provider_id,
    rating: row.rating ?? 0,
    comment,
    customerName,
    customerAvatar: null,
    helpful,
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

// ─── Helper: get or create a "password" storage map in profiles metadata ──────
// We store username+password in the profiles.display_name and metadata fields
// since profiles doesn't have those columns directly.

// We'll use display_name for username and metadata field for password.
// Actually profiles doesn't have a metadata column. We'll use a workaround:
// store password in the display_name field as "username:::password" temporarily
// This is for demo purposes only (not production-grade auth).

function encodeCredentials(username: string, password: string, role?: string): string {
  const base = `${username}:::${password}`;
  return role === "admin" ? `${base}:::admin` : base;
}

function decodeCredentials(displayName: string | null): { username: string; password: string; role?: string } {
  if (!displayName || !displayName.includes(":::")) {
    return { username: displayName ?? "", password: "" };
  }
  const parts = displayName.split(":::");
  const username = parts[0];
  const password = parts[1] ?? "";
  const role = parts[2] === "admin" ? "admin" : undefined;
  return { username, password, role };
}

// ─── Storage Implementation ───────────────────────────────────────────────────

export class SupabaseStorage {

  async getUser(id: string): Promise<User | undefined> {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) return undefined;
    const { username, password, role } = decodeCredentials(data.display_name);
    return { ...mapProfile(data, role), username, password };
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const { data, error } = await supabase.from("profiles").select("*").like("display_name", `${username}:::%`).maybeSingle();
    if (error) throw error;
    if (!data) return undefined;
    const { username: u, password, role } = decodeCredentials(data.display_name);
    return { ...mapProfile(data, role), username: u, password };
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const { data, error } = await supabase.from("profiles").select("*").eq("email", email).maybeSingle();
    if (error) throw error;
    if (!data) return undefined;
    const { username, password, role } = decodeCredentials(data.display_name);
    return { ...mapProfile(data, role), username, password };
  }

  async createUser(data: InsertUser): Promise<User> {
    const isAdmin = data.role === "admin";
    const row = {
      id: randomUUID(),
      email: data.email,
      full_name: data.fullName,
      display_name: encodeCredentials(data.username, data.password, data.role),
      phone: data.phone ?? null,
      is_provider: isAdmin ? true : data.role === "provider",
      bio: data.bio ?? null,
      rating: 0,
      total_reviews: 0,
      is_active: true,
    };
    const { data: created, error } = await supabase.from("profiles").insert(row).select().single();
    if (error) throw error;
    return { ...mapProfile(created, isAdmin ? "admin" : undefined), username: data.username, password: data.password };
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const existing = await this.getUser(id);
    if (!existing) return undefined;

    const row: any = {};
    if (updates.fullName !== undefined) row.full_name = updates.fullName;
    if (updates.bio !== undefined) row.bio = updates.bio;
    if (updates.phone !== undefined) row.phone = updates.phone;
    if (updates.avatar !== undefined) row.avatar_url = updates.avatar;
    if (updates.rating !== undefined) row.rating = updates.rating;
    if (updates.reviewCount !== undefined) row.total_reviews = updates.reviewCount;
    if (updates.verified !== undefined) row.is_active = updates.verified;
    if (updates.role !== undefined) {
      row.is_provider = updates.role === "provider" || updates.role === "admin";
      const creds = decodeCredentials(existing.username + ":::" + existing.password + (existing.role === "admin" ? ":::admin" : ""));
      row.display_name = encodeCredentials(existing.username, existing.password, updates.role);
    }

    const { data, error } = await supabase.from("profiles").update(row).eq("id", id).select().maybeSingle();
    if (error) throw error;
    if (!data) return undefined;
    const { username, password, role } = decodeCredentials(data.display_name);
    return { ...mapProfile(data, role), username, password };
  }

  async getAllUsers(): Promise<User[]> {
    const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row: any) => {
      const { username, password, role } = decodeCredentials(row.display_name);
      return { ...mapProfile(row, role), username, password };
    });
  }

  async getServices(filters?: { category?: string; search?: string; minPrice?: number; maxPrice?: number; minRating?: number }): Promise<Service[]> {
    let query = supabase.from("services").select("*").eq("active", true);

    if (filters?.minPrice != null) {
      query = query.gte("base_price", filters.minPrice);
    }
    if (filters?.maxPrice != null) {
      query = query.lte("base_price", filters.maxPrice);
    }
    if (filters?.category && filters.category !== "all") {
      // Category is stored as "cat:<category>" in the tags array
      query = query.contains("tags", [`cat:${filters.category}`]);
    }

    const { data, error } = await query;
    if (error) throw error;

    let results = (data ?? []).map(mapService);

    if (filters?.minRating != null) results = results.filter(s => (s.rating ?? 0) >= filters.minRating!);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      results = results.filter(s => s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q) || s.category.toLowerCase().includes(q));
    }
    return results;
  }

  async getService(id: string): Promise<Service | undefined> {
    const { data, error } = await supabase.from("services").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? mapService(data) : undefined;
  }

  async getServicesByProvider(providerId: string): Promise<Service[]> {
    const { data, error } = await supabase.from("services").select("*").eq("provider_id", providerId);
    if (error) throw error;
    return (data ?? []).map(mapService);
  }

  async createService(data: InsertService): Promise<Service> {
    const row: any = {
      id: randomUUID(),
      provider_id: data.providerId,
      title: data.title,
      description: data.description,
      base_price: data.price,
      price_unit: data.priceUnit ?? "fixed",
      tags: [`cat:${data.category}`, ...(data.tags ?? [])],
      active: data.available ?? true,
      listing_status: "pending_approval",
      location_type: data.location ?? "Austin, TX",
      ...(data.image ? { image_url: data.image } : {}),
    };
    const { data: created, error } = await supabase.from("services").insert(row).select().single();
    if (error) throw error;
    return mapService(created);
  }

  async updateService(id: string, updates: Partial<Service>): Promise<Service | undefined> {
    const row: any = {};
    if (updates.title !== undefined) row.title = updates.title;
    if (updates.description !== undefined) row.description = updates.description;
    if (updates.price !== undefined) row.base_price = updates.price;
    if (updates.priceUnit !== undefined) row.price_unit = updates.priceUnit;
    if (updates.image !== undefined) row.image_url = updates.image;
    if (updates.location !== undefined) row.location_type = updates.location;
    if (updates.available !== undefined) row.active = updates.available;
    if (updates.listingStatus !== undefined) row.listing_status = updates.listingStatus;
    // Note: Supabase services table does not have rating/review_count columns — skip these
    if (updates.tags !== undefined) {
      // Preserve the cat: prefix tag when updating other tags
      const { data: current } = await supabase.from("services").select("tags").eq("id", id).maybeSingle();
      const catTag = ((current?.tags as string[]) ?? []).find((t: string) => t.startsWith("cat:"));
      row.tags = catTag ? [catTag, ...(updates.tags || [])] : updates.tags;
    }
    if (updates.category !== undefined) {
      const { data: current } = await supabase.from("services").select("tags").eq("id", id).maybeSingle();
      const otherTags = ((current?.tags as string[]) ?? []).filter((t: string) => !t.startsWith("cat:"));
      row.tags = [`cat:${updates.category}`, ...otherTags];
    }

    if (Object.keys(row).length === 0) return this.getService(id);
    const { data, error } = await supabase.from("services").update(row).eq("id", id).select().maybeSingle();
    if (error) throw error;
    return data ? mapService(data) : undefined;
  }

  async deleteService(id: string): Promise<void> {
    const { error } = await supabase.from("services").update({ active: false }).eq("id", id);
    if (error) throw error;
  }

  async getBookings(userId: string, role: string): Promise<Booking[]> {
    const column = role === "provider" ? "provider_id" : "customer_id";
    const { data, error } = await supabase.from("bookings").select("*").eq(column, userId).neq("status", "deleted");
    if (error) {
      const { data: d2, error: e2 } = await supabase.from("bookings").select("*").eq(column, userId);
      if (e2) throw e2;
      return (d2 ?? []).map(mapBooking);
    }
    return (data ?? []).map(mapBooking);
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    const { data, error } = await supabase.from("bookings").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? mapBooking(data) : undefined;
  }

  async createBooking(data: InsertBooking): Promise<Booking> {
    const row = {
      id: randomUUID(),
      service_id: data.serviceId,
      customer_id: data.customerId,
      provider_id: data.providerId,
      status: data.status ?? "pending",
      scheduled_start: `${data.scheduledDate}T${data.scheduledTime}:00Z`,
      price: data.totalPrice,
      currency: "PKR",
      metadata: {
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        notes: data.notes ?? null,
        address: data.address,
        payment_method: data.paymentMethod ?? "cash",
        commission_amount: data.commissionAmount ?? 0,
        commission_status: data.commissionStatus ?? "pending",
      },
    };
    const { data: created, error } = await supabase.from("bookings").insert(row).select().single();
    if (error) throw error;
    return mapBooking(created);
  }

  async updateBookingStatus(id: string, status: string): Promise<Booking | undefined> {
    const { data, error } = await supabase.from("bookings").update({ status }).eq("id", id).select().maybeSingle();
    if (error) throw error;
    return data ? mapBooking(data) : undefined;
  }

  async updateBooking(id: string, updates: Partial<Booking>): Promise<Booking | undefined> {
    const row: any = {};
    if (updates.status !== undefined) row.status = updates.status;
    if (updates.totalPrice !== undefined) row.price = updates.totalPrice;

    const { data: current } = await supabase.from("bookings").select("metadata").eq("id", id).maybeSingle();
    const existingMeta = current?.metadata || {};
    const metaUpdates: any = {};
    if (updates.address !== undefined) metaUpdates.address = updates.address;
    if (updates.paymentMethod !== undefined) metaUpdates.payment_method = updates.paymentMethod;
    if (updates.commissionAmount !== undefined) metaUpdates.commission_amount = updates.commissionAmount;
    if (updates.commissionStatus !== undefined) metaUpdates.commission_status = updates.commissionStatus;
    if (updates.notes !== undefined) metaUpdates.notes = updates.notes;
    if (updates.scheduledDate !== undefined) {
      metaUpdates.scheduledDate = updates.scheduledDate;
      row.scheduled_start = `${updates.scheduledDate}T${updates.scheduledTime || existingMeta.scheduledTime || '00:00'}:00Z`;
    }
    if (updates.scheduledTime !== undefined) {
      metaUpdates.scheduledTime = updates.scheduledTime;
      row.scheduled_start = `${updates.scheduledDate || existingMeta.scheduledDate || '2026-01-01'}T${updates.scheduledTime}:00Z`;
    }
    row.metadata = { ...existingMeta, ...metaUpdates };

    const { data, error } = await supabase.from("bookings").update(row).eq("id", id).select().maybeSingle();
    if (error) throw error;
    return data ? mapBooking(data) : undefined;
  }

  async getReviewsByService(serviceId: string): Promise<Review[]> {
    // serviceId is encoded in the title field as "ss:<serviceId>|..."
    const { data, error } = await supabase.from("reviews").select("*").like("title", `ss:${serviceId}|%`);
    if (error) throw error;
    return (data ?? []).filter(r => !r.deleted).map(mapReview);
  }

  async getReviewsByProvider(providerId: string): Promise<Review[]> {
    const { data, error } = await supabase.from("reviews").select("*").eq("provider_id", providerId);
    if (error) return [];
    return (data ?? []).filter(r => !r.deleted).map(mapReview);
  }

  async createReview(data: InsertReview): Promise<Review> {
    const encodedTitle = `ss:${data.serviceId}|${data.customerName}|0`;

    // Ensure we have a real booking UUID — create a placeholder if needed
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.bookingId ?? "");
    let bookingId = isUUID ? data.bookingId : null;

    if (!bookingId) {
      // Create a placeholder completed booking so the FK constraint is satisfied.
      // Uses the actual Supabase column names (differs from shared schema mapping).
      const now = new Date();
      const placeholderBooking: any = {
        id: randomUUID(),
        service_id: data.serviceId,
        customer_id: data.customerId,
        provider_id: data.providerId,
        status: "completed",
        scheduled_start: now.toISOString(),
        price: 0,
        currency: "USD",
        address: "N/A",
        metadata: { scheduledDate: now.toISOString().split("T")[0], scheduledTime: "00:00", notes: "Review booking" },
      };
      const { data: booking, error: bErr } = await supabase.from("bookings").insert(placeholderBooking).select().single();
      if (bErr) throw new Error("Could not create review: " + bErr.message);
      bookingId = booking.id;
    }

    const row: any = {
      id: randomUUID(),
      booking_id: bookingId,
      customer_id: data.customerId,
      provider_id: data.providerId,
      rating: data.rating,
      body: data.comment,
      title: encodedTitle,
    };

    const { data: created, error } = await supabase.from("reviews").insert(row).select().single();
    if (error) throw error;
    const review = mapReview(created);

    // Note: service rating is computed live from reviews in the API response.
    // Supabase services table has no rating/review_count columns to persist.

    return review;
  }

  // ─── Seed ─────────────────────────────────────────────────────────────────

  async seed() {
    // Check if already seeded (by email)
    const { data: existing } = await supabase.from("profiles").select("id").eq("email", "marcus@skillserv.com").maybeSingle();
    if (existing) return;

    // Provider IDs (valid UUIDs)
    const P1 = "11111111-0000-0000-0000-000000000001";
    const P2 = "11111111-0000-0000-0000-000000000002";
    const P3 = "11111111-0000-0000-0000-000000000003";
    const P4 = "11111111-0000-0000-0000-000000000004";
    const C1 = "22222222-0000-0000-0000-000000000001";
    const C2 = "22222222-0000-0000-0000-000000000002";
    const S1 = "33333333-0000-0000-0000-000000000001";
    const S2 = "33333333-0000-0000-0000-000000000002";
    const S3 = "33333333-0000-0000-0000-000000000003";
    const S4 = "33333333-0000-0000-0000-000000000004";
    const S5 = "33333333-0000-0000-0000-000000000005";
    const S6 = "33333333-0000-0000-0000-000000000006";
    const S7 = "33333333-0000-0000-0000-000000000007";
    const S8 = "33333333-0000-0000-0000-000000000008";
    const B1 = "44444444-0000-0000-0000-000000000001";
    const B2 = "44444444-0000-0000-0000-000000000002";
    const B3 = "44444444-0000-0000-0000-000000000003";
    const B4 = "44444444-0000-0000-0000-000000000004";
    const B5 = "44444444-0000-0000-0000-000000000005";
    const B6 = "44444444-0000-0000-0000-000000000006";

    const users = [
      { id: P1, email: "marcus@skillserv.com", full_name: "Marcus Johnson", display_name: encodeCredentials("marcus_fix", "hashed"), is_provider: true, bio: "Licensed electrician with 12 years of experience.", phone: "(512) 555-0101", rating: 4.9, total_reviews: 187 },
      { id: P2, email: "sarah@skillserv.com", full_name: "Sarah Chen", display_name: encodeCredentials("sarah_sparkling", "hashed"), is_provider: true, bio: "Professional cleaner and organizer.", phone: "(512) 555-0102", rating: 4.8, total_reviews: 203 },
      { id: P3, email: "mike@skillserv.com", full_name: "Mike Rodriguez", display_name: encodeCredentials("mike_plumb", "hashed"), is_provider: true, bio: "Master plumber. Emergency service available 24/7.", phone: "(512) 555-0103", rating: 4.7, total_reviews: 142 },
      { id: P4, email: "lisa@skillserv.com", full_name: "Lisa Thompson", display_name: encodeCredentials("lisa_movers", "hashed"), is_provider: true, bio: "Professional moving service.", phone: "(512) 555-0104", rating: 4.8, total_reviews: 95 },
      { id: C1, email: "alex@example.com", full_name: "Alex Rivera", display_name: encodeCredentials("alex_user", "hashed"), is_provider: false, rating: 0, total_reviews: 0 },
      { id: C2, email: "jordan@example.com", full_name: "Jordan Kim", display_name: encodeCredentials("jordan_user", "hashed"), is_provider: false, rating: 0, total_reviews: 0 },
    ];

    for (const u of users) {
      await supabase.from("profiles").insert({ ...u, is_active: true }).select();
    }

    const services = [
      { id: S1, provider_id: P2, title: "Deep House Cleaning", description: "Thorough top-to-bottom cleaning of your entire home. Includes all rooms, bathrooms, kitchen, and common areas. Eco-friendly products used.", base_price: 120, price_unit: "fixed", tags: ["cat:cleaning", "eco-friendly", "insured", "background-checked"] },
      { id: S2, provider_id: P1, title: "Electrical Panel Upgrade", description: "Safe and certified upgrade of your home's electrical panel. Bring your home up to code and increase capacity for modern appliances.", base_price: 350, price_unit: "fixed", tags: ["cat:electrical", "licensed", "certified", "insured"] },
      { id: S3, provider_id: P3, title: "Pipe Repair & Leak Fix", description: "Fast diagnosis and repair of leaky pipes, drains, and fixtures. Emergency service available. Satisfaction guaranteed.", base_price: 85, price_unit: "hour", tags: ["cat:plumbing", "emergency-service", "licensed", "warranty"] },
      { id: S4, provider_id: P4, title: "Local Moving Help", description: "Professional moving assistance for apartments, houses, and offices. We handle packing, loading, transport, and unloading with care.", base_price: 90, price_unit: "hour", tags: ["cat:moving", "fully-insured", "2-person-team", "truck-included"] },
      { id: S5, provider_id: P2, title: "Furniture Assembly", description: "Expert assembly of all furniture brands including IKEA, Wayfair, and more. Bring your own furniture or we can pick it up.", base_price: 75, price_unit: "fixed", tags: ["cat:assembly", "all-brands", "fast", "guaranteed"] },
      { id: S6, provider_id: P1, title: "TV Mounting & Setup", description: "Professional TV wall mounting for any size screen. Includes cable management, level mounting, and full AV setup.", base_price: 95, price_unit: "fixed", tags: ["cat:tv-mounting", "any-size", "cable-management", "av-setup"] },
      { id: S7, provider_id: P3, title: "Water Heater Installation", description: "Install or replace your water heater quickly and safely. All brands and types supported. Permits handled if needed.", base_price: 280, price_unit: "fixed", tags: ["cat:plumbing", "all-brands", "permit-included", "warranty"] },
      { id: S8, provider_id: P2, title: "Regular House Cleaning", description: "Weekly or bi-weekly cleaning service to keep your home spotless. Customizable checklist. Same cleaner every visit.", base_price: 80, price_unit: "fixed", tags: ["cat:cleaning", "recurring", "same-cleaner", "flexible-schedule"] },
    ];

    for (const s of services) {
      await supabase.from("services").insert({ ...s, active: true, location_type: "Austin, TX" }).select();
    }

    // Seed bookings
    const bookings = [
      { id: B1, service_id: S1, customer_id: C1, provider_id: P2, status: "completed", scheduled_start: "2024-01-20T10:00:00Z", price: 120, currency: "USD", address: "123 Main St, Austin, TX", metadata: { scheduledDate: "2024-01-20", scheduledTime: "10:00", notes: "Please focus on kitchen and bathrooms" } },
      { id: B2, service_id: S1, customer_id: C2, provider_id: P2, status: "completed", scheduled_start: "2024-02-15T09:00:00Z", price: 120, currency: "USD", address: "456 Oak Ave, Austin, TX", metadata: { scheduledDate: "2024-02-15", scheduledTime: "09:00", notes: null } },
      { id: B3, service_id: S2, customer_id: C1, provider_id: P1, status: "completed", scheduled_start: "2024-01-25T14:00:00Z", price: 350, currency: "USD", address: "123 Main St, Austin, TX", metadata: { scheduledDate: "2024-01-25", scheduledTime: "14:00", notes: "Panel in garage" } },
      { id: B4, service_id: S3, customer_id: C2, provider_id: P3, status: "completed", scheduled_start: "2024-02-28T08:00:00Z", price: 170, currency: "USD", address: "456 Oak Ave, Austin, TX", metadata: { scheduledDate: "2024-02-28", scheduledTime: "08:00", notes: "Leaking under kitchen sink" } },
      { id: B5, service_id: S4, customer_id: C1, provider_id: P4, status: "completed", scheduled_start: "2024-03-05T08:00:00Z", price: 360, currency: "USD", address: "789 Pine St, Austin, TX", metadata: { scheduledDate: "2024-03-05", scheduledTime: "08:00", notes: "3BR house, 2nd floor elevator" } },
      { id: B6, service_id: S6, customer_id: C2, provider_id: P1, status: "completed", scheduled_start: "2024-03-10T13:00:00Z", price: 95, currency: "USD", address: "456 Oak Ave, Austin, TX", metadata: { scheduledDate: "2024-03-10", scheduledTime: "13:00", notes: "65 inch TV" } },
    ];

    for (const b of bookings) {
      await supabase.from("bookings").insert(b).select();
    }

    // Seed reviews — encode serviceId|customerName|helpful in the title field
    const reviews = [
      { id: "55555555-0000-0000-0000-000000000001", booking_id: B1, customer_id: C1, provider_id: P2, rating: 5, body: "Sarah did an absolutely incredible job! My apartment looks brand new. She was punctual, professional, and very thorough.", title: `ss:${S1}|Alex R.|12` },
      { id: "55555555-0000-0000-0000-000000000002", booking_id: B2, customer_id: C2, provider_id: P2, rating: 5, body: "Best cleaning service I've ever used. The team was amazing and the results were perfect. Highly recommend!", title: `ss:${S1}|Jordan K.|8` },
      { id: "55555555-0000-0000-0000-000000000003", booking_id: B3, customer_id: C1, provider_id: P1, rating: 5, body: "Marcus is a true professional. He upgraded our electrical panel efficiently and explained everything clearly. Very trustworthy.", title: `ss:${S2}|Alex R.|15` },
      { id: "55555555-0000-0000-0000-000000000004", booking_id: B4, customer_id: C2, provider_id: P3, rating: 4, body: "Mike fixed our leaking pipe within hours of calling. Great emergency response. Would definitely hire again.", title: `ss:${S3}|Jordan K.|6` },
      { id: "55555555-0000-0000-0000-000000000005", booking_id: B5, customer_id: C1, provider_id: P4, rating: 5, body: "Lisa's team was incredible. They moved our entire 3-bedroom house in one day without a single scratch. Worth every penny.", title: `ss:${S4}|Alex R.|20` },
      { id: "55555555-0000-0000-0000-000000000006", booking_id: B6, customer_id: C2, provider_id: P1, rating: 5, body: "Perfect TV mounting. Marcus hid all the cables and the setup looks amazing. Super clean work.", title: `ss:${S6}|Jordan K.|9` },
    ];

    for (const r of reviews) {
      await supabase.from("reviews").insert(r).select();
    }

    console.log("Supabase seed completed successfully");
  }

  async ensureAdmin() {
    const adminEmail = "musakhani5728@gmail.com";
    const { data: existing } = await supabase.from("profiles").select("id, display_name").eq("email", adminEmail).maybeSingle();
    if (existing) {
      const { role } = decodeCredentials(existing.display_name);
      if (role !== "admin") {
        const { username, password } = decodeCredentials(existing.display_name);
        await supabase.from("profiles").update({
          display_name: encodeCredentials(username || "musakhani", password || "Admin@123", "admin"),
          is_provider: true,
          is_active: true,
        }).eq("id", existing.id);
        console.log("Admin role granted to existing account:", adminEmail);
      }
      return;
    }
    const adminId = randomUUID();
    await supabase.from("profiles").insert({
      id: adminId,
      email: adminEmail,
      full_name: "Musa Khani",
      display_name: encodeCredentials("musakhani", "Admin@123", "admin"),
      is_provider: true,
      is_active: true,
      rating: 0,
      total_reviews: 0,
    });
    console.log("Admin account created:", adminEmail);
  }
}
