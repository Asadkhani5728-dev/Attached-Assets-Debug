-- SkillServ Pakistan Extended Features Migration
-- Run this in the Supabase SQL Editor

-- Provider Metadata Table
CREATE TABLE IF NOT EXISTS provider_metadata (
  provider_id VARCHAR PRIMARY KEY REFERENCES users(id),
  latitude REAL,
  longitude REAL,
  verification_status TEXT DEFAULT 'pending',
  registration_fee_paid BOOLEAN DEFAULT FALSE,
  document_url TEXT,
  selfie_url TEXT,
  is_promoted BOOLEAN DEFAULT FALSE,
  promotion_level TEXT DEFAULT 'none',
  promotion_expiry TEXT,
  match_score INTEGER DEFAULT 0,
  city TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE provider_metadata DISABLE ROW LEVEL SECURITY;

-- Job Proofs Table
CREATE TABLE IF NOT EXISTS job_proofs (
  booking_id VARCHAR PRIMARY KEY REFERENCES bookings(id),
  before_photo_url TEXT,
  after_photo_url TEXT,
  video_url TEXT,
  created_at TEXT NOT NULL
);
ALTER TABLE job_proofs DISABLE ROW LEVEL SECURITY;

-- Promotions Table
CREATE TABLE IF NOT EXISTS promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id VARCHAR NOT NULL REFERENCES users(id),
  level TEXT NOT NULL,
  days INTEGER DEFAULT 0,
  expiry_date TEXT NOT NULL,
  amount_paid REAL NOT NULL,
  status TEXT DEFAULT 'pending_payment',
  created_at TEXT NOT NULL
);
ALTER TABLE promotions DISABLE ROW LEVEL SECURITY;

-- Add listing_status to services table
ALTER TABLE services ADD COLUMN IF NOT EXISTS listing_status TEXT DEFAULT 'approved';

-- Add status and days columns to promotions (if table already exists)
ALTER TABLE promotions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending_payment';
ALTER TABLE promotions ADD COLUMN IF NOT EXISTS days INTEGER DEFAULT 0;
