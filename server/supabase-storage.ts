import { supabase } from "./supabase";
import { randomUUID } from "crypto";
import type { User, InsertUser, Service, InsertService, Booking, InsertBooking, Review, InsertReview } from "@shared/schema";
import type { IStorage } from "./storage";

function mapUser(row: any): User {
  return {
    id: row.id,
    username: row.username,
    password: row.password,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    avatar: row.avatar ?? null,
    bio: row.bio ?? null,
    location: row.location ?? null,
    phone: row.phone ?? null,
    rating: row.rating ?? 0,
    reviewCount: row.review_count ?? 0,
    verified: row.verified ?? false,
    createdAt: row.created_at,
  };
}

function mapService(row: any): Service {
  return {
    id: row.id,
    providerId: row.provider_id,
    title: row.title,
    description: row.description,
    category: row.category,
    price: row.price,
    priceUnit: row.price_unit,
    image: row.image ?? null,
    location: row.location,
    rating: row.rating ?? 0,
    reviewCount: row.review_count ?? 0,
    available: row.available ?? true,
    tags: row.tags ?? [],
    createdAt: row.created_at,
  };
}

function mapBooking(row: any): Booking {
  return {
    id: row.id,
    serviceId: row.service_id,
    customerId: row.customer_id,
    providerId: row.provider_id,
    status: row.status,
    scheduledDate: row.scheduled_date,
    scheduledTime: row.scheduled_time,
    notes: row.notes ?? null,
    totalPrice: row.total_price,
    address: row.address,
    createdAt: row.created_at,
  };
}

function mapReview(row: any): Review {
  return {
    id: row.id,
    serviceId: row.service_id,
    bookingId: row.booking_id,
    customerId: row.customer_id,
    providerId: row.provider_id,
    rating: row.rating,
    comment: row.comment,
    customerName: row.customer_name,
    customerAvatar: row.customer_avatar ?? null,
    helpful: row.helpful ?? 0,
    createdAt: row.created_at,
  };
}

export class SupabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const { data, error } = await supabase.from("users").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? mapUser(data) : undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const { data, error } = await supabase.from("users").select("*").eq("username", username).maybeSingle();
    if (error) throw error;
    return data ? mapUser(data) : undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const { data, error } = await supabase.from("users").select("*").eq("email", email).maybeSingle();
    if (error) throw error;
    return data ? mapUser(data) : undefined;
  }

  async createUser(data: InsertUser): Promise<User> {
    const row = {
      id: randomUUID(),
      username: data.username,
      password: data.password,
      full_name: data.fullName,
      email: data.email,
      role: data.role ?? "customer",
      avatar: data.avatar ?? null,
      bio: data.bio ?? null,
      location: data.location ?? null,
      phone: data.phone ?? null,
      rating: 0,
      review_count: 0,
      verified: false,
      created_at: new Date().toISOString(),
    };
    const { data: created, error } = await supabase.from("users").insert(row).select().single();
    if (error) throw error;
    return mapUser(created);
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const updates: any = {};
    if (data.fullName !== undefined) updates.full_name = data.fullName;
    if (data.avatar !== undefined) updates.avatar = data.avatar;
    if (data.bio !== undefined) updates.bio = data.bio;
    if (data.location !== undefined) updates.location = data.location;
    if (data.phone !== undefined) updates.phone = data.phone;
    if (data.rating !== undefined) updates.rating = data.rating;
    if (data.reviewCount !== undefined) updates.review_count = data.reviewCount;
    if (data.verified !== undefined) updates.verified = data.verified;

    const { data: updated, error } = await supabase.from("users").update(updates).eq("id", id).select().maybeSingle();
    if (error) throw error;
    return updated ? mapUser(updated) : undefined;
  }

  async getServices(filters?: { category?: string; search?: string; minPrice?: number; maxPrice?: number; minRating?: number }): Promise<Service[]> {
    let query = supabase.from("services").select("*").eq("available", true);

    if (filters?.category && filters.category !== "all") {
      query = query.eq("category", filters.category);
    }
    if (filters?.minPrice != null) {
      query = query.gte("price", filters.minPrice);
    }
    if (filters?.maxPrice != null) {
      query = query.lte("price", filters.maxPrice);
    }
    if (filters?.minRating != null) {
      query = query.gte("rating", filters.minRating);
    }

    const { data, error } = await query;
    if (error) throw error;

    let results = (data ?? []).map(mapService);

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      results = results.filter(s =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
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
    const row = {
      id: randomUUID(),
      provider_id: data.providerId,
      title: data.title,
      description: data.description,
      category: data.category,
      price: data.price,
      price_unit: data.priceUnit ?? "fixed",
      image: data.image ?? null,
      location: data.location,
      rating: 0,
      review_count: 0,
      available: data.available ?? true,
      tags: data.tags ?? [],
      created_at: new Date().toISOString(),
    };
    const { data: created, error } = await supabase.from("services").insert(row).select().single();
    if (error) throw error;
    return mapService(created);
  }

  async updateService(id: string, data: Partial<Service>): Promise<Service | undefined> {
    const updates: any = {};
    if (data.title !== undefined) updates.title = data.title;
    if (data.description !== undefined) updates.description = data.description;
    if (data.category !== undefined) updates.category = data.category;
    if (data.price !== undefined) updates.price = data.price;
    if (data.priceUnit !== undefined) updates.price_unit = data.priceUnit;
    if (data.image !== undefined) updates.image = data.image;
    if (data.location !== undefined) updates.location = data.location;
    if (data.rating !== undefined) updates.rating = data.rating;
    if (data.reviewCount !== undefined) updates.review_count = data.reviewCount;
    if (data.available !== undefined) updates.available = data.available;
    if (data.tags !== undefined) updates.tags = data.tags;

    const { data: updated, error } = await supabase.from("services").update(updates).eq("id", id).select().maybeSingle();
    if (error) throw error;
    return updated ? mapService(updated) : undefined;
  }

  async deleteService(id: string): Promise<void> {
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) throw error;
  }

  async getBookings(userId: string, role: string): Promise<Booking[]> {
    const column = role === "provider" ? "provider_id" : "customer_id";
    const { data, error } = await supabase.from("bookings").select("*").eq(column, userId);
    if (error) throw error;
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
      scheduled_date: data.scheduledDate,
      scheduled_time: data.scheduledTime,
      notes: data.notes ?? null,
      total_price: data.totalPrice,
      address: data.address,
      created_at: new Date().toISOString(),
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

  async getReviewsByService(serviceId: string): Promise<Review[]> {
    const { data, error } = await supabase.from("reviews").select("*").eq("service_id", serviceId);
    if (error) throw error;
    return (data ?? []).map(mapReview);
  }

  async getReviewsByProvider(providerId: string): Promise<Review[]> {
    const { data, error } = await supabase.from("reviews").select("*").eq("provider_id", providerId);
    if (error) throw error;
    return (data ?? []).map(mapReview);
  }

  async createReview(data: InsertReview): Promise<Review> {
    const row = {
      id: randomUUID(),
      service_id: data.serviceId,
      booking_id: data.bookingId,
      customer_id: data.customerId,
      provider_id: data.providerId,
      rating: data.rating,
      comment: data.comment,
      customer_name: data.customerName,
      customer_avatar: data.customerAvatar ?? null,
      helpful: 0,
      created_at: new Date().toISOString(),
    };
    const { data: created, error } = await supabase.from("reviews").insert(row).select().single();
    if (error) throw error;
    const review = mapReview(created);

    const allReviews = await this.getReviewsByService(data.serviceId);
    const avg = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
    await this.updateService(data.serviceId, {
      rating: Math.round(avg * 10) / 10,
      reviewCount: allReviews.length,
    });

    return review;
  }
}
