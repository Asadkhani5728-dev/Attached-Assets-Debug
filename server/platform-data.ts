import { supabase } from "./supabase";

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
  expiryDate: string;
  amountPaid: number;
  createdAt: string;
}

class PlatformData {
  private useFallback = false;
  private providerMetaMap = new Map<string, ProviderMetadata>();
  private jobProofsMap = new Map<string, JobProof>();
  private promotionsMap = new Map<string, Promotion>();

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
    };

    const newData = { ...(existing || defaultValue), ...updates };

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
      expiry_date: promo.expiryDate,
      amount_paid: promo.amountPaid,
      created_at: promo.createdAt,
    };
    const { data, error } = await supabase.from("promotions").insert(row).select().single();
    if (error) throw error;
    return this.mapPromotion(data);
  }

  async getActivePromotions(): Promise<Promotion[]> {
    const now = new Date().toISOString();
    if (this.useFallback) {
      return Array.from(this.promotionsMap.values()).filter(p => p.expiryDate > now);
    }
    const { data, error } = await supabase.from("promotions").select("*").gt("expiry_date", now);
    if (error) throw error;
    return (data || []).map(this.mapPromotion);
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
      expiryDate: row.expiry_date,
      amountPaid: row.amount_paid,
      createdAt: row.created_at,
    };
  }
}

export const platformData = new PlatformData();
