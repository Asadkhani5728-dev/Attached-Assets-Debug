import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertServiceSchema, insertBookingSchema, insertReviewSchema } from "@shared/schema";
import { sendVerificationEmail } from "./gmail";

// ─── In-memory verification code store ────────────────────────────────────────
// Maps email → { code, name, role, password, username, expiresAt }
interface PendingVerification {
  code: string;
  name: string;
  role: "customer" | "provider";
  password: string;
  username: string;
  expiresAt: number;
}
const pendingVerifications = new Map<string, PendingVerification>();

function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function cleanExpired() {
  const now = Date.now();
  for (const [email, v] of pendingVerifications.entries()) {
    if (v.expiresAt < now) pendingVerifications.delete(email);
  }
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {

  // ─── Auth ──────────────────────────────────────────────────────────────────

  // Step 1: Request a verification code (send email)
  app.post("/api/auth/send-verification", async (req, res) => {
    try {
      cleanExpired();
      const { email, fullName, role, password } = req.body;

      if (!email || !fullName || !password || !role) {
        return res.status(400).json({ message: "All fields are required." });
      }
      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters." });
      }

      const existing = await storage.getUserByEmail(email);
      if (existing) return res.status(400).json({ message: "An account with this email already exists.", code: "EMAIL_EXISTS" });

      const code = generateCode();
      const username = email.split("@")[0].replace(/[^a-z0-9]/gi, "_").toLowerCase();

      pendingVerifications.set(email.toLowerCase(), {
        code,
        name: fullName,
        role,
        password,
        username,
        expiresAt: Date.now() + 10 * 60 * 1000, // 10 min
      });

      await sendVerificationEmail(email, fullName, code);
      res.json({ message: "Verification code sent. Please check your inbox." });
    } catch (e: any) {
      console.error("Send verification error:", e);
      res.status(500).json({ message: "Failed to send verification email. " + (e.message || "") });
    }
  });

  // Step 2: Verify code and create account
  app.post("/api/auth/verify-email", async (req, res) => {
    try {
      const { email, code } = req.body;
      if (!email || !code) return res.status(400).json({ message: "Email and code are required." });

      const pending = pendingVerifications.get(email.toLowerCase());
      if (!pending) return res.status(400).json({ message: "No verification pending for this email. Please request a new code.", code: "NO_PENDING" });
      if (Date.now() > pending.expiresAt) {
        pendingVerifications.delete(email.toLowerCase());
        return res.status(400).json({ message: "Verification code has expired. Please request a new one.", code: "EXPIRED" });
      }
      if (code.trim() !== pending.code) {
        return res.status(400).json({ message: "Incorrect code. Please try again.", code: "WRONG_CODE" });
      }

      // Code is correct — create the user
      pendingVerifications.delete(email.toLowerCase());

      const data = insertUserSchema.parse({
        fullName: pending.name,
        email: email.toLowerCase(),
        username: pending.username,
        password: pending.password,
        role: pending.role,
      });

      const user = await storage.createUser(data);
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) {
      console.error("Verify email error:", e);
      res.status(400).json({ message: e.message });
    }
  });

  // Legacy direct register (kept for internal/test use)
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      const existing = await storage.getUserByEmail(data.email);
      if (existing) return res.status(400).json({ message: "Email already registered" });
      const user = await storage.createUser(data);
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await storage.getUserByEmail(email);
      if (!user) return res.status(401).json({ message: "No account found with this email. Please sign up first.", code: "EMAIL_NOT_FOUND" });
      if (user.password !== password) return res.status(401).json({ message: "Incorrect password. Please try again.", code: "WRONG_PASSWORD" });
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.get("/api/users/:id", async (req, res) => {
    const user = await storage.getUser(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    const { password: _, ...safe } = user;
    res.json(safe);
  });

  // ─── Services ─────────────────────────────────────────────────────────────

  app.get("/api/services", async (req, res) => {
    const { category, search, minPrice, maxPrice, minRating } = req.query;
    const services = await storage.getServices({
      category: category as string,
      search: search as string,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minRating: minRating ? Number(minRating) : undefined,
    });
    const enriched = await Promise.all(services.map(async (s) => {
      const provider = await storage.getUser(s.providerId);
      return { ...s, provider: provider ? { id: provider.id, fullName: provider.fullName, rating: provider.rating, verified: provider.verified, avatar: provider.avatar } : null };
    }));
    res.json(enriched);
  });

  app.get("/api/services/:id", async (req, res) => {
    const service = await storage.getService(req.params.id);
    if (!service) return res.status(404).json({ message: "Service not found" });
    const provider = await storage.getUser(service.providerId);
    const reviews = await storage.getReviewsByService(service.id);
    res.json({ ...service, provider: provider ? { id: provider.id, fullName: provider.fullName, rating: provider.rating, reviewCount: provider.reviewCount, verified: provider.verified, bio: provider.bio, location: provider.location, avatar: provider.avatar } : null, reviews });
  });

  app.get("/api/providers/:id/services", async (req, res) => {
    const services = await storage.getServicesByProvider(req.params.id);
    res.json(services);
  });

  app.post("/api/services", async (req, res) => {
    try {
      const data = insertServiceSchema.parse(req.body);
      const service = await storage.createService(data);
      res.json(service);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.patch("/api/services/:id", async (req, res) => {
    const service = await storage.updateService(req.params.id, req.body);
    if (!service) return res.status(404).json({ message: "Service not found" });
    res.json(service);
  });

  app.delete("/api/services/:id", async (req, res) => {
    await storage.deleteService(req.params.id);
    res.json({ success: true });
  });

  // ─── Bookings ─────────────────────────────────────────────────────────────

  app.get("/api/bookings", async (req, res) => {
    const { userId, role } = req.query;
    if (!userId || !role) return res.status(400).json({ message: "userId and role required" });
    const bookings = await storage.getBookings(userId as string, role as string);
    const enriched = await Promise.all(bookings.map(async (b) => {
      const service = await storage.getService(b.serviceId);
      const customer = await storage.getUser(b.customerId);
      const provider = await storage.getUser(b.providerId);
      return { ...b, service, customer: customer ? { id: customer.id, fullName: customer.fullName } : null, provider: provider ? { id: provider.id, fullName: provider.fullName } : null };
    }));
    res.json(enriched);
  });

  app.post("/api/bookings", async (req, res) => {
    try {
      const data = insertBookingSchema.parse(req.body);
      const booking = await storage.createBooking(data);
      res.json(booking);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.patch("/api/bookings/:id/status", async (req, res) => {
    const { status } = req.body;
    const booking = await storage.updateBookingStatus(req.params.id, status);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    res.json(booking);
  });

  // ─── Reviews ──────────────────────────────────────────────────────────────

  app.get("/api/reviews/service/:serviceId", async (req, res) => {
    const reviews = await storage.getReviewsByService(req.params.serviceId);
    res.json(reviews);
  });

  app.get("/api/reviews/provider/:providerId", async (req, res) => {
    const reviews = await storage.getReviewsByProvider(req.params.providerId);
    res.json(reviews);
  });

  app.post("/api/reviews", async (req, res) => {
    try {
      const data = insertReviewSchema.parse(req.body);
      const review = await storage.createReview(data);
      res.json(review);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  // ─── Admin ────────────────────────────────────────────────────────────────

  app.get("/api/admin/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(u => ({ id: u.id, fullName: u.fullName, email: u.email, role: u.role, verified: u.verified, createdAt: u.createdAt })));
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/admin/users/:id/role", async (req, res) => {
    try {
      const { role } = req.body;
      if (!["customer", "provider", "admin"].includes(role)) return res.status(400).json({ message: "Invalid role" });
      const user = await storage.updateUser(req.params.id, { role });
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json({ id: user.id, role: user.role });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.get("/api/admin/stats", async (req, res) => {
    try {
      const [users, services] = await Promise.all([storage.getAllUsers(), storage.getServices()]);
      res.json({
        totalUsers: users.length,
        totalProviders: users.filter(u => u.role === "provider" || u.role === "admin").length,
        totalCustomers: users.filter(u => u.role === "customer").length,
        totalServices: services.length,
      });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ─── Dashboard ────────────────────────────────────────────────────────────

  app.get("/api/dashboard/stats", async (req, res) => {
    const { userId, role } = req.query;
    if (!userId || !role) return res.status(400).json({ message: "Required" });
    const bookings = await storage.getBookings(userId as string, role as string);
    const completed = bookings.filter(b => b.status === "completed");
    const pending = bookings.filter(b => b.status === "pending");
    const inProgress = bookings.filter(b => b.status === "in_progress");
    const totalRevenue = completed.reduce((sum, b) => sum + b.totalPrice, 0);
    res.json({ total: bookings.length, completed: completed.length, pending: pending.length, inProgress: inProgress.length, totalRevenue });
  });

  return httpServer;
}
