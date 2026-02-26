import { supabase } from "./supabase";

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  "Karachi": { lat: 24.8607, lng: 67.0011 },
  "Lahore": { lat: 31.5204, lng: 74.3587 },
  "Islamabad": { lat: 33.6844, lng: 73.0479 },
  "Rawalpindi": { lat: 33.5651, lng: 73.0169 },
  "Faisalabad": { lat: 31.4504, lng: 73.135 },
  "Multan": { lat: 30.1575, lng: 71.5249 },
  "Peshawar": { lat: 34.0151, lng: 71.5249 },
  "Quetta": { lat: 30.1798, lng: 66.975 },
  "Sialkot": { lat: 32.4945, lng: 74.5229 },
  "Gujranwala": { lat: 32.1877, lng: 74.1945 },
  "Austin, TX": { lat: 30.2672, lng: -97.7431 },
};

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export interface ProviderMetadata {
  providerId: string;
  latitude: number | null;
  longitude: number | null;
  verificationStatus: "pending" | "approved" | "rejected";
  registrationFeePaid: boolean;
  documentUrl: string | null;
  selfieUrl: string | null;
  isPromoted: boolean;
  promotionLevel: "none" | "basic" | "featured" | "premium";
  promotionExpiry: string | null;
  matchScore: number;
  city: string | null;
  availableDays: string[];
  availableTimeStart: string;
  availableTimeEnd: string;
  availableNow: boolean;
  isFeatured: boolean;
}

export interface ServicePackage {
  id: string;
  providerId: string;
  title: string;
  price: number;
  description: string;
  createdAt: string;
}

export interface JobProof {
  bookingId: string;
  beforePhotoUrl: string | null;
  afterPhotoUrl: string | null;
  videoUrl: string | null;
  createdAt: string;
}

export interface Promotion {
  id?: string;
  providerId: string;
  level: "basic" | "featured" | "premium";
  days: number;
  expiryDate: string;
  amountPaid: number;
  status: "pending_payment" | "active" | "expired";
  createdAt: string;
}

class PlatformData {
  private useFallback = false;
  private providerMetaMap = new Map<string, ProviderMetadata>();
  private jobProofsMap = new Map<string, JobProof>();
  private promotionsMap = new Map<string, Promotion>();
  private servicePackagesMap = new Map<string, ServicePackage>();

  async init() {
    try {
      // Check if tables exist by doing a limit 0 select
      const { error } = await supabase.from("provider_metadata").select("*").limit(0);
      if (error) {
        console.warn("Supabase platform tables not found, using in-memory fallback:", error.message);
        this.useFallback = true;
      } else {
        console.log("Supabase platform tables initialized.");
        this.useFallback = false;
      }
    } catch (e) {
      console.error("Failed to init platform data:", e);
      this.useFallback = true;
    }
  }

  async getProviderMeta(providerId: string): Promise<ProviderMetadata | undefined> {
    if (this.useFallback) {
      return this.providerMetaMap.get(providerId);
    }
    try {
      const { data, error } = await supabase
        .from("provider_metadata")
        .select("*")
        .eq("provider_id", providerId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return undefined;
      return this.mapProviderMeta(data);
    } catch (e) {
      console.error(`Error fetching provider meta for ${providerId}:`, e);
      return this.providerMetaMap.get(providerId);
    }
  }

  async getAllProviderMeta(): Promise<ProviderMetadata[]> {
    if (this.useFallback) {
      return Array.from(this.providerMetaMap.values());
    }
    try {
      const { data, error } = await supabase
        .from("provider_metadata")
        .select("*");
      if (error) throw error;
      return (data || []).map(row => this.mapProviderMeta(row));
    } catch (e) {
      console.error("Error fetching all provider meta:", e);
      return Array.from(this.providerMetaMap.values());
    }
  }

  async updateProviderMeta(providerId: string, updates: Partial<ProviderMetadata>): Promise<ProviderMetadata> {
    const existing = await this.getProviderMeta(providerId);
    const defaultValue: ProviderMetadata = {
      providerId,
      latitude: null,
      longitude: null,
      verificationStatus: "pending",
      registrationFeePaid: false,
      documentUrl: null,
      selfieUrl: null,
      isPromoted: false,
      promotionLevel: "none",
      promotionExpiry: null,
      matchScore: 0,
      city: null,
      availableDays: [],
      availableTimeStart: "09:00",
      availableTimeEnd: "17:00",
      availableNow: false,
      isFeatured: false,
    };

    const newData = { ...(existing || defaultValue), ...updates };

    if (newData.city && (!newData.latitude || !newData.longitude)) {
      const coords = CITY_COORDINATES[newData.city];
      if (coords) {
        newData.latitude = coords.lat + (Math.random() - 0.5) * 0.05;
        newData.longitude = coords.lng + (Math.random() - 0.5) * 0.05;
      }
    }

    if (this.useFallback) {
      this.providerMetaMap.set(providerId, newData);
      return newData;
    }

    const row = this.unmapProviderMeta(newData);
    const { data, error } = await supabase
      .from("provider_metadata")
      .upsert(row)
      .select()
      .single();
    if (error) throw error;
    return this.mapProviderMeta(data);
  }

  async createJobProof(proof: JobProof): Promise<JobProof> {
    if (this.useFallback) {
      this.jobProofsMap.set(proof.bookingId, proof);
      return proof;
    }
    const row = {
      booking_id: proof.bookingId,
      before_photo_url: proof.beforePhotoUrl,
      after_photo_url: proof.afterPhotoUrl,
      video_url: proof.videoUrl,
      created_at: proof.createdAt,
    };
    const { data, error } = await supabase.from("job_proofs").insert(row).select().single();
    if (error) throw error;
    return this.mapJobProof(data);
  }

  async getJobProof(bookingId: string): Promise<JobProof | undefined> {
    if (this.useFallback) {
      return this.jobProofsMap.get(bookingId);
    }
    const { data, error } = await supabase.from("job_proofs").select("*").eq("booking_id", bookingId).maybeSingle();
    if (error) throw error;
    if (!data) return undefined;
    return this.mapJobProof(data);
  }

  async createPromotion(promo: Promotion): Promise<Promotion> {
    if (this.useFallback) {
      const id = Math.random().toString(36).substr(2, 9);
      const newPromo = { ...promo, id };
      this.promotionsMap.set(id, newPromo);
      return newPromo;
    }
    const row = {
      provider_id: promo.providerId,
      level: promo.level,
      days: promo.days,
      expiry_date: promo.expiryDate,
      amount_paid: promo.amountPaid,
      status: promo.status || "pending_payment",
      created_at: promo.createdAt,
    };
    const { data, error } = await supabase.from("promotions").insert(row).select().single();
    if (error) throw error;
    return this.mapPromotion(data);
  }

  async getActivePromotions(): Promise<Promotion[]> {
    const now = new Date().toISOString();
    if (this.useFallback) {
      return Array.from(this.promotionsMap.values()).filter(p => p.status === "active" && p.expiryDate > now);
    }
    const { data, error } = await supabase.from("promotions").select("*").eq("status", "active").gt("expiry_date", now);
    if (error) throw error;
    return (data || []).map(this.mapPromotion);
  }

  async getAllPromotions(): Promise<Promotion[]> {
    if (this.useFallback) {
      return Array.from(this.promotionsMap.values());
    }
    const { data, error } = await supabase.from("promotions").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(this.mapPromotion);
  }

  async updatePromotionStatus(promoId: string, status: "pending_payment" | "active" | "expired"): Promise<Promotion | undefined> {
    if (this.useFallback) {
      const promo = this.promotionsMap.get(promoId);
      if (!promo) return undefined;
      promo.status = status;
      this.promotionsMap.set(promoId, promo);
      return promo;
    }
    const { data, error } = await supabase.from("promotions").update({ status }).eq("id", promoId).select().single();
    if (error) throw error;
    return this.mapPromotion(data);
  }

  async getServicePackages(providerId: string): Promise<ServicePackage[]> {
    return Array.from(this.servicePackagesMap.values()).filter(p => p.providerId === providerId);
  }

  async createServicePackage(pkg: Omit<ServicePackage, "id">): Promise<ServicePackage> {
    const id = Math.random().toString(36).substr(2, 9);
    const newPkg: ServicePackage = { ...pkg, id };
    this.servicePackagesMap.set(id, newPkg);
    return newPkg;
  }

  async deleteServicePackage(id: string): Promise<boolean> {
    return this.servicePackagesMap.delete(id);
  }

  private mapProviderMeta(row: any): ProviderMetadata {
    return {
      providerId: row.provider_id,
      latitude: row.latitude,
      longitude: row.longitude,
      verificationStatus: row.verification_status,
      registrationFeePaid: row.registration_fee_paid,
      documentUrl: row.document_url,
      selfieUrl: row.selfie_url,
      isPromoted: row.is_promoted,
      promotionLevel: row.promotion_level,
      promotionExpiry: row.promotion_expiry,
      matchScore: row.match_score,
      city: row.city,
      availableDays: row.available_days || [],
      availableTimeStart: row.available_time_start || "09:00",
      availableTimeEnd: row.available_time_end || "17:00",
      availableNow: row.available_now || false,
      isFeatured: row.is_featured || false,
    };
  }

  private unmapProviderMeta(data: ProviderMetadata): any {
    return {
      provider_id: data.providerId,
      latitude: data.latitude,
      longitude: data.longitude,
      verification_status: data.verificationStatus,
      registration_fee_paid: data.registrationFeePaid,
      document_url: data.documentUrl,
      selfie_url: data.selfieUrl,
      is_promoted: data.isPromoted,
      promotion_level: data.promotionLevel,
      promotion_expiry: data.promotionExpiry,
      match_score: data.matchScore,
      city: data.city,
      available_days: data.availableDays || [],
      available_time_start: data.availableTimeStart || "09:00",
      available_time_end: data.availableTimeEnd || "17:00",
      available_now: data.availableNow || false,
      is_featured: data.isFeatured || false,
    };
  }

  private mapJobProof(row: any): JobProof {
    return {
      bookingId: row.booking_id,
      beforePhotoUrl: row.before_photo_url,
      afterPhotoUrl: row.after_photo_url,
      videoUrl: row.video_url,
      createdAt: row.created_at,
    };
  }

  private mapPromotion(row: any): Promotion {
    return {
      id: row.id,
      providerId: row.provider_id,
      level: row.level,
      days: row.days || 0,
      expiryDate: row.expiry_date,
      amountPaid: row.amount_paid,
      status: row.status || "pending_payment",
      createdAt: row.created_at,
    };
  }
}

export const platformData = new PlatformData();
