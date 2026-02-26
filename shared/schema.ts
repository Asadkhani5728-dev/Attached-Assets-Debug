import { pgTable, text, varchar, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("customer"),
  avatar: text("avatar"),
  bio: text("bio"),
  location: text("location"),
  phone: text("phone"),
  rating: real("rating").default(0),
  reviewCount: integer("review_count").default(0),
  verified: boolean("verified").default(false),
  createdAt: text("created_at").notNull(),
});

export const services = pgTable("services", {
  id: varchar("id").primaryKey(),
  providerId: varchar("provider_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  price: real("price").notNull(),
  priceUnit: text("price_unit").notNull().default("fixed"),
  image: text("image"),
  location: text("location").notNull(),
  rating: real("rating").default(0),
  reviewCount: integer("review_count").default(0),
  available: boolean("available").default(true),
  listingStatus: text("listing_status").notNull().default("pending_approval"),
  tags: text("tags").array(),
  createdAt: text("created_at").notNull(),
});

export const bookings = pgTable("bookings", {
  id: varchar("id").primaryKey(),
  serviceId: varchar("service_id").notNull(),
  customerId: varchar("customer_id").notNull(),
  providerId: varchar("provider_id").notNull(),
  status: text("status").notNull().default("pending"),
  scheduledDate: text("scheduled_date").notNull(),
  scheduledTime: text("scheduled_time").notNull(),
  notes: text("notes"),
  totalPrice: real("total_price").notNull(),
  address: text("address").notNull(),
  paymentMethod: text("payment_method").default("cash"),
  commissionAmount: real("commission_amount").default(0),
  commissionStatus: text("commission_status").default("pending"),
  createdAt: text("created_at").notNull(),
});

export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey(),
  serviceId: varchar("service_id").notNull(),
  bookingId: varchar("booking_id").notNull(),
  customerId: varchar("customer_id").notNull(),
  providerId: varchar("provider_id").notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  customerName: text("customer_name").notNull(),
  customerAvatar: text("customer_avatar"),
  helpful: integer("helpful").default(0),
  createdAt: text("created_at").notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, rating: true, reviewCount: true, verified: true });
export const insertServiceSchema = createInsertSchema(services).omit({ id: true, createdAt: true, rating: true, reviewCount: true });
export const insertBookingSchema = createInsertSchema(bookings).omit({ id: true, createdAt: true });
export const insertReviewSchema = createInsertSchema(reviews).omit({ id: true, createdAt: true, helpful: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Service = typeof services.$inferSelect;
export type InsertService = z.infer<typeof insertServiceSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;
