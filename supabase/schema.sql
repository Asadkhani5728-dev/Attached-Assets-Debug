-- SkillServ Database Schema for Supabase
-- Run this in the Supabase SQL Editor
-- This drops and recreates tables with the correct column names

DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table
CREATE TABLE users (
  id VARCHAR PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'customer',
  avatar TEXT,
  bio TEXT,
  location TEXT,
  phone TEXT,
  rating REAL DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  verified BOOLEAN DEFAULT FALSE,
  created_at TEXT NOT NULL
);
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- Services table
CREATE TABLE services (
  id VARCHAR PRIMARY KEY,
  provider_id VARCHAR NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL,
  price_unit TEXT NOT NULL DEFAULT 'fixed',
  image TEXT,
  location TEXT NOT NULL,
  rating REAL DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  available BOOLEAN DEFAULT TRUE,
  tags TEXT[] DEFAULT '{}',
  created_at TEXT NOT NULL
);
ALTER TABLE services DISABLE ROW LEVEL SECURITY;

-- Bookings table
CREATE TABLE bookings (
  id VARCHAR PRIMARY KEY,
  service_id VARCHAR NOT NULL,
  customer_id VARCHAR NOT NULL,
  provider_id VARCHAR NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  scheduled_date TEXT NOT NULL,
  scheduled_time TEXT NOT NULL,
  notes TEXT,
  total_price REAL NOT NULL,
  address TEXT NOT NULL,
  created_at TEXT NOT NULL
);
ALTER TABLE bookings DISABLE ROW LEVEL SECURITY;

-- Reviews table
CREATE TABLE reviews (
  id VARCHAR PRIMARY KEY,
  service_id VARCHAR NOT NULL,
  booking_id VARCHAR NOT NULL,
  customer_id VARCHAR NOT NULL,
  provider_id VARCHAR NOT NULL,
  rating INTEGER NOT NULL,
  comment TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_avatar TEXT,
  helpful INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
ALTER TABLE reviews DISABLE ROW LEVEL SECURITY;

-- Seed providers
INSERT INTO users (id, username, password, full_name, email, role, avatar, bio, location, phone, rating, review_count, verified, created_at) VALUES
('p1', 'marcus_fix', 'hashed', 'Marcus Johnson', 'marcus@skillserv.com', 'provider', NULL, 'Licensed electrician with 12 years of experience. Specializing in residential and commercial wiring.', 'Austin, TX', '(512) 555-0101', 4.9, 187, TRUE, '2023-01-10T00:00:00Z'),
('p2', 'sarah_sparkling', 'hashed', 'Sarah Chen', 'sarah@skillserv.com', 'provider', NULL, 'Professional cleaner and organizer. I treat your home like my own.', 'Austin, TX', '(512) 555-0102', 4.8, 203, TRUE, '2023-02-15T00:00:00Z'),
('p3', 'mike_plumb', 'hashed', 'Mike Rodriguez', 'mike@skillserv.com', 'provider', NULL, 'Master plumber. No job too big or small. Emergency service available 24/7.', 'Austin, TX', '(512) 555-0103', 4.7, 142, TRUE, '2023-03-01T00:00:00Z'),
('p4', 'lisa_movers', 'hashed', 'Lisa Thompson', 'lisa@skillserv.com', 'provider', NULL, 'Professional moving service. Fast, careful, and affordable.', 'Austin, TX', '(512) 555-0104', 4.8, 95, TRUE, '2023-04-20T00:00:00Z');

-- Seed customers
INSERT INTO users (id, username, password, full_name, email, role, avatar, bio, location, phone, rating, review_count, verified, created_at) VALUES
('c1', 'alex_user', 'hashed', 'Alex Rivera', 'alex@example.com', 'customer', NULL, NULL, 'Austin, TX', NULL, 0, 0, FALSE, '2024-01-05T00:00:00Z'),
('c2', 'jordan_user', 'hashed', 'Jordan Kim', 'jordan@example.com', 'customer', NULL, NULL, 'Austin, TX', NULL, 0, 0, FALSE, '2024-02-10T00:00:00Z');

-- Seed services
INSERT INTO services (id, provider_id, title, description, category, price, price_unit, image, location, rating, review_count, available, tags, created_at) VALUES
('s1', 'p2', 'Deep House Cleaning', 'Thorough top-to-bottom cleaning of your entire home. Includes all rooms, bathrooms, kitchen, and common areas. Eco-friendly products used.', 'cleaning', 120, 'fixed', '/service_cleaning.jpg', 'Austin, TX', 4.9, 78, TRUE, ARRAY['eco-friendly','insured','background-checked'], '2023-05-01T00:00:00Z'),
('s2', 'p1', 'Electrical Panel Upgrade', 'Safe and certified upgrade of your home''s electrical panel. Bring your home up to code and increase capacity for modern appliances.', 'electrical', 350, 'fixed', '/service_electrical.jpg', 'Austin, TX', 4.8, 45, TRUE, ARRAY['licensed','certified','insured'], '2023-05-10T00:00:00Z'),
('s3', 'p3', 'Pipe Repair & Leak Fix', 'Fast diagnosis and repair of leaky pipes, drains, and fixtures. Emergency service available. Satisfaction guaranteed.', 'plumbing', 85, 'hour', '/service_plumbing.jpg', 'Austin, TX', 4.7, 62, TRUE, ARRAY['emergency-service','licensed','warranty'], '2023-05-15T00:00:00Z'),
('s4', 'p4', 'Local Moving Help', 'Professional moving assistance for apartments, houses, and offices. We handle packing, loading, transport, and unloading with care.', 'moving', 90, 'hour', '/service_moving.jpg', 'Austin, TX', 4.8, 41, TRUE, ARRAY['fully-insured','2-person-team','truck-included'], '2023-05-20T00:00:00Z'),
('s5', 'p2', 'Furniture Assembly', 'Expert assembly of all furniture brands including IKEA, Wayfair, and more. Bring your own furniture or we can pick it up.', 'assembly', 75, 'fixed', '/service_furniture.jpg', 'Austin, TX', 4.6, 33, TRUE, ARRAY['all-brands','fast','guaranteed'], '2023-06-01T00:00:00Z'),
('s6', 'p1', 'TV Mounting & Setup', 'Professional TV wall mounting for any size screen. Includes cable management, level mounting, and full AV setup.', 'tv-mounting', 95, 'fixed', '/service_tv.jpg', 'Austin, TX', 4.9, 57, TRUE, ARRAY['any-size','cable-management','av-setup'], '2023-06-10T00:00:00Z'),
('s7', 'p3', 'Water Heater Installation', 'Install or replace your water heater quickly and safely. All brands and types supported. Permits handled if needed.', 'plumbing', 280, 'fixed', '/service_plumbing.jpg', 'Austin, TX', 4.7, 28, TRUE, ARRAY['all-brands','permit-included','warranty'], '2023-06-15T00:00:00Z'),
('s8', 'p2', 'Regular House Cleaning', 'Weekly or bi-weekly cleaning service to keep your home spotless. Customizable checklist. Same cleaner every visit.', 'cleaning', 80, 'fixed', '/service_cleaning.jpg', 'Austin, TX', 4.8, 92, TRUE, ARRAY['recurring','same-cleaner','flexible-schedule'], '2023-07-01T00:00:00Z');

-- Seed bookings
INSERT INTO bookings (id, service_id, customer_id, provider_id, status, scheduled_date, scheduled_time, notes, total_price, address, created_at) VALUES
('b1', 's1', 'c1', 'p2', 'completed', '2024-01-20', '10:00', 'Please focus on kitchen and bathrooms', 120, '123 Main St, Austin, TX', '2024-01-15T00:00:00Z'),
('b2', 's1', 'c2', 'p2', 'completed', '2024-02-15', '09:00', NULL, 120, '456 Oak Ave, Austin, TX', '2024-02-10T00:00:00Z'),
('b3', 's2', 'c1', 'p1', 'completed', '2024-01-25', '14:00', 'Panel in garage', 350, '123 Main St, Austin, TX', '2024-01-20T00:00:00Z'),
('b4', 's3', 'c2', 'p3', 'completed', '2024-02-28', '08:00', 'Leaking under kitchen sink', 170, '456 Oak Ave, Austin, TX', '2024-02-27T00:00:00Z'),
('b5', 's4', 'c1', 'p4', 'completed', '2024-03-05', '08:00', '3BR house, 2nd floor elevator', 360, '789 Pine St, Austin, TX', '2024-03-01T00:00:00Z'),
('b6', 's6', 'c2', 'p1', 'completed', '2024-03-10', '13:00', '65 inch TV', 95, '456 Oak Ave, Austin, TX', '2024-03-08T00:00:00Z');

-- Seed reviews
INSERT INTO reviews (id, service_id, booking_id, customer_id, provider_id, rating, comment, customer_name, customer_avatar, helpful, created_at) VALUES
('r1', 's1', 'b1', 'c1', 'p2', 5, 'Sarah did an absolutely incredible job! My apartment looks brand new. She was punctual, professional, and very thorough.', 'Alex R.', NULL, 12, '2024-01-20T00:00:00Z'),
('r2', 's1', 'b2', 'c2', 'p2', 5, 'Best cleaning service I''ve ever used. The team was amazing and the results were perfect. Highly recommend!', 'Jordan K.', NULL, 8, '2024-02-15T00:00:00Z'),
('r3', 's2', 'b3', 'c1', 'p1', 5, 'Marcus is a true professional. He upgraded our electrical panel efficiently and explained everything clearly. Very trustworthy.', 'Alex R.', NULL, 15, '2024-01-25T00:00:00Z'),
('r4', 's3', 'b4', 'c2', 'p3', 4, 'Mike fixed our leaking pipe within hours of calling. Great emergency response. Would definitely hire again.', 'Jordan K.', NULL, 6, '2024-02-28T00:00:00Z'),
('r5', 's4', 'b5', 'c1', 'p4', 5, 'Lisa''s team was incredible. They moved our entire 3-bedroom house in one day without a single scratch. Worth every penny.', 'Alex R.', NULL, 20, '2024-03-05T00:00:00Z'),
('r6', 's6', 'b6', 'c2', 'p1', 5, 'Perfect TV mounting. Marcus hid all the cables and the setup looks amazing. Super clean work.', 'Jordan K.', NULL, 9, '2024-03-10T00:00:00Z');
