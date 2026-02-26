import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertServiceSchema, insertBookingSchema, insertReviewSchema } from "@shared/schema";
import { sendVerificationEmail } from "./gmail";
import { haversineDistance, platformData } from "./platform-data";
import { updateProviderLocation, getProviderLocation, addSSEClient, computeETA } from "./live-tracking";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";

const liveStatusMap = new Map<string, { status: string; updatedAt: string }>();

const uploadDir = path.join(process.cwd(), "uploads");
const fileStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${randomUUID()}${ext}`);
  },
});
const upload = multer({
  storage: fileStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedExt = /\.(jpeg|jpg|png|gif|webp)$/i;
    const allowedMime = /^image\/(jpeg|png|gif|webp)$/;
    const extOk = allowedExt.test(path.extname(file.originalname));
    const mimeOk = allowedMime.test(file.mimetype);
    if (extOk && mimeOk) {
      cb(null, true);
    } else {
      cb(new Error("Only image files (JPEG, PNG, GIF, WebP) are allowed."));
    }
  },
});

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
  for (const [email, v] of Array.from(pendingVerifications.entries())) {
    if (v.expiresAt < now) pendingVerifications.delete(email);
  }
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {

  app.use("/uploads", async (req, res, next) => {
    if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(401).json({ message: "Not authenticated" });
    next();
  }, express.static(uploadDir));

  app.post("/api/upload", async (req, res, next) => {
    if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(401).json({ message: "Not authenticated" });
    next();
  }, upload.single("file"), (req, res) => {
    if (!req.file) return res.status(400).json({ message: "No file uploaded or invalid file type. Only JPEG, PNG, GIF, and WebP are allowed." });
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl, filename: req.file.filename });
  });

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
    const { category, search, minPrice, maxPrice, minRating, city, userLat, userLng, sortBy, availableNow } = req.query;
    const services = await storage.getServices({
      category: category as string,
      search: search as string,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minRating: minRating ? Number(minRating) : undefined,
    });

    const providerMetas = await storage.getAllProviderMeta();
    const metaMap = new Map(providerMetas.map(m => [m.providerId, m]));

    const hasUserLocation = userLat && userLng;
    const uLat = hasUserLocation ? Number(userLat) : 0;
    const uLng = hasUserLocation ? Number(userLng) : 0;

    const allUsers = await storage.getAllUsers();
    const providerBookingsCache = new Map<string, { completed: number; total: number }>();

    const enriched = await Promise.all(services.map(async (s) => {
      const provider = await storage.getUser(s.providerId);
      const meta = metaMap.get(s.providerId);
      
      if (meta?.verificationStatus !== "approved") {
        return null;
      }

      if (s.listingStatus !== "approved") {
        return null;
      }

      let bookingStats = providerBookingsCache.get(s.providerId);
      if (!bookingStats) {
        const bookings = await storage.getBookings(s.providerId, "provider");
        const completed = bookings.filter(b => b.status === "completed").length;
        bookingStats = { completed, total: bookings.length };
        providerBookingsCache.set(s.providerId, bookingStats);
      }

      const completedJobs = bookingStats.completed;
      const providerRating = provider?.rating || 0;
      const topPerformer = providerRating >= 4.8 && completedJobs >= 10;

      let distance: number | null = null;
      if (hasUserLocation && meta?.latitude && meta?.longitude) {
        distance = haversineDistance(uLat, uLng, meta.latitude, meta.longitude);
      }

      const ratingFactor = (providerRating / 5) * 40;
      const completionRate = bookingStats.total > 0 ? bookingStats.completed / bookingStats.total : 0;
      const completionFactor = completionRate * 30;
      let distanceFactor = 15;
      if (hasUserLocation && distance !== null) {
        distanceFactor = Math.max(0, 100 - distance * 2) / 100 * 15;
      }
      const responseFactor = 15;
      const computedMatchScore = Math.round(ratingFactor + completionFactor + distanceFactor + responseFactor);

      return { 
        ...s, 
        provider: provider ? { 
          id: provider.id, 
          fullName: provider.fullName, 
          rating: provider.rating, 
          verified: provider.verified, 
          avatar: provider.avatar 
        } : null,
        meta: meta || null,
        isPromoted: meta?.isPromoted || false,
        promotionLevel: meta?.promotionLevel || "none",
        distance,
        availableNow: meta?.availableNow || false,
        isFeatured: meta?.isFeatured || false,
        topPerformer,
        completedJobs,
        matchScore: computedMatchScore,
      };
    }));

    let filtered = enriched.filter((item): item is NonNullable<typeof item> => item !== null);

    if (city && city !== "all") {
      filtered = filtered.filter(s => s.meta?.city === city);
    }

    if (availableNow === "true") {
      filtered = filtered.filter(s => s.availableNow);
    }

    const promoWeights: Record<string, number> = {
      "premium": 3,
      "featured": 2,
      "basic": 1,
      "none": 0
    };

    if (sortBy === "nearest" && hasUserLocation) {
      filtered.sort((a, b) => {
        const dA = a.distance ?? 999999;
        const dB = b.distance ?? 999999;
        return dA - dB;
      });
    } else {
      filtered.sort((a, b) => {
        const featA = a.isFeatured ? 1 : 0;
        const featB = b.isFeatured ? 1 : 0;
        if (featA !== featB) return featB - featA;

        const weightA = promoWeights[a.promotionLevel || "none"] || 0;
        const weightB = promoWeights[b.promotionLevel || "none"] || 0;
        if (weightA !== weightB) return weightB - weightA;

        if (hasUserLocation) {
          const dA = a.distance ?? 999999;
          const dB = b.distance ?? 999999;
          if (dA !== dB) return dA - dB;
        }

        if (city && city !== "all") {
          const aCityMatch = a.meta?.city === city ? 1 : 0;
          const bCityMatch = b.meta?.city === city ? 1 : 0;
          if (aCityMatch !== bCityMatch) return bCityMatch - aCityMatch;
        }

        const matchA = a.matchScore || 0;
        const matchB = b.matchScore || 0;
        if (matchA !== matchB) return matchB - matchA;

        const ratingA = a.rating || 0;
        const ratingB = b.rating || 0;
        if (ratingA !== ratingB) return ratingB - ratingA;

        return 0;
      });
    }

    res.json(filtered);
  });

  app.get("/api/providers/:id/meta", async (req, res) => {
    try {
      const meta = await storage.getProviderMeta(req.params.id);
      res.json(meta || {});
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/providers/:id/meta", async (req, res) => {
    try {
      const meta = await storage.updateProviderMeta(req.params.id, req.body);
      res.json(meta);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.updateUser(req.params.id, req.body);
      if (!user) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.get("/api/providers/:id", async (req, res) => {
    const provider = await storage.getUser(req.params.id);
    if (!provider) return res.status(404).json({ message: "Provider not found" });
    
    const meta = await storage.getProviderMeta(provider.id);
    const services = await storage.getServicesByProvider(provider.id);
    const reviews = await storage.getReviewsByProvider(provider.id);
    const packages = await platformData.getServicePackages(provider.id);

    const bookings = await storage.getBookings(provider.id, "provider");
    const completed = bookings.filter(b => b.status === "completed").length;
    const completionRate = bookings.length > 0 ? completed / bookings.length : 0;

    const ratingScore = (provider.rating || 0) / 5 * 40;
    const completionScore = completionRate * 30;
    const matchScore = Math.round(ratingScore + completionScore + 30);

    const completedJobs = completed;
    const topPerformer = (provider.rating || 0) >= 4.8 && completedJobs >= 10;

    const safeMeta = meta || {
      providerId: provider.id,
      matchScore: matchScore,
      verificationStatus: "pending",
      registrationFeePaid: false,
      isPromoted: false,
      promotionLevel: "none",
      city: null,
      availableDays: [],
      availableTimeStart: "09:00",
      availableTimeEnd: "17:00",
      availableNow: false,
      isFeatured: false,
    };

    if (!meta) {
      await storage.updateProviderMeta(provider.id, { matchScore });
    }

    res.json({
      ...provider,
      meta: { ...safeMeta, matchScore },
      services,
      reviews,
      packages,
      topPerformer,
      completedJobs,
      availableNow: meta?.availableNow || false,
      isFeatured: meta?.isFeatured || false,
      availableDays: meta?.availableDays || [],
      availableTimeStart: meta?.availableTimeStart || "09:00",
      availableTimeEnd: meta?.availableTimeEnd || "17:00",
    });
  });

  app.get("/api/providers/:id/services", async (req, res) => {
    const services = await storage.getServicesByProvider(req.params.id);
    res.json(services);
  });

  app.post("/api/services", async (req, res) => {
    try {
      const data = insertServiceSchema.parse(req.body);

      const providerMeta = await storage.getProviderMeta(data.providerId);
      if (!providerMeta?.documentUrl || !providerMeta?.selfieUrl) {
        return res.status(400).json({ message: "ID verification required. Please upload your ID document and selfie in Provider Registration before creating services." });
      }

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
      const liveStatus = liveStatusMap.get(b.id) || null;
      return { ...b, service, customer: customer ? { id: customer.id, fullName: customer.fullName } : null, provider: provider ? { id: provider.id, fullName: provider.fullName } : null, liveStatus };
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

  // ─── Job Proofs ─────────────────────────────────────────────────────────────

  app.post("/api/bookings/:id/proof", async (req, res) => {
    try {
      const { beforePhotoUrl, afterPhotoUrl, videoUrl, description } = req.body;
      const bookingId = req.params.id;

      if (!beforePhotoUrl || !afterPhotoUrl || !videoUrl) {
        return res.status(400).json({ message: "Before photo, after photo, and completion video are all required." });
      }

      const proof = await storage.createJobProof({
        bookingId,
        beforePhotoUrl,
        afterPhotoUrl,
        videoUrl,
        createdAt: new Date().toISOString(),
      });

      // Update booking status to completed after proof is uploaded
      const booking = await storage.updateBookingStatus(bookingId, "completed");
      if (!booking) return res.status(404).json({ message: "Booking not found" });

      res.json({ proof, booking });
    } catch (e: any) {
      console.error("Create job proof error:", e);
      res.status(400).json({ message: e.message });
    }
  });

  app.get("/api/bookings/:id/proof", async (req, res) => {
    try {
      const proof = await storage.getJobProof(req.params.id);
      if (!proof) return res.status(404).json({ message: "Proof not found" });
      res.json(proof);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // ─── Live Location Tracking ─────────────────────────────────────────────

  app.post("/api/tracking/location", async (req, res) => {
    const { providerId, lat, lng } = req.body;
    if (!providerId || lat == null || lng == null) {
      return res.status(400).json({ message: "providerId, lat, lng required" });
    }
    updateProviderLocation(providerId, Number(lat), Number(lng));
    res.json({ success: true });
  });

  app.get("/api/tracking/location/:providerId", async (req, res) => {
    const loc = getProviderLocation(req.params.providerId);
    if (!loc) return res.json({ active: false });
    const staleMs = Date.now() - loc.updatedAt;
    if (staleMs > 120000) return res.json({ active: false });
    res.json({ active: true, ...loc });
  });

  app.get("/api/tracking/eta/:providerId", async (req, res) => {
    const { customerLat, customerLng } = req.query;
    if (!customerLat || !customerLng) return res.status(400).json({ message: "customerLat, customerLng required" });
    const loc = getProviderLocation(req.params.providerId);
    if (!loc) return res.json({ active: false, distanceKm: null, etaMinutes: null });
    const staleMs = Date.now() - loc.updatedAt;
    if (staleMs > 120000) return res.json({ active: false, distanceKm: null, etaMinutes: null });
    const eta = computeETA(loc.lat, loc.lng, Number(customerLat), Number(customerLng));
    res.json({ active: true, ...loc, ...eta });
  });

  app.get("/api/tracking/stream/:providerId", async (req, res) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write("data: {\"connected\":true}\n\n");

    const loc = getProviderLocation(req.params.providerId);
    if (loc) {
      res.write(`data: ${JSON.stringify(loc)}\n\n`);
    }

    addSSEClient(req.params.providerId, res);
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

  app.get("/api/admin/run-migrations", async (_req, res) => {
    try {
      const fs = await import("fs/promises");
      const path = await import("path");
      const sql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations.sql"), "utf-8");
      res.type("text/plain").send(sql);
    } catch (e: any) {
      res.status(500).json({ message: "Failed to read migration file: " + e.message });
    }
  });

  app.get("/api/admin/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const providerMetas = await storage.getAllProviderMeta();
      const metaMap = new Map(providerMetas.map(m => [m.providerId, m]));
      res.json(users.map(u => ({
        id: u.id, fullName: u.fullName, email: u.email, role: u.role, verified: u.verified, createdAt: u.createdAt,
        isFeatured: u.role === "provider" ? (metaMap.get(u.id)?.isFeatured || false) : undefined,
      })));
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

  app.get("/api/admin/pending-providers", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const providers = users.filter(u => u.role === "provider");
      const providerMetas = await storage.getAllProviderMeta();
      const metaMap = new Map(providerMetas.map(m => [m.providerId, m]));

      const pending = providers.map(p => ({
        ...p,
        meta: metaMap.get(p.id) || null
      })).filter(p => p.meta?.verificationStatus === "pending");

      res.json(pending);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/admin/providers/:id/approve", async (req, res) => {
    try {
      await storage.updateProviderMeta(req.params.id, { verificationStatus: "approved" });
      await storage.updateUser(req.params.id, { verified: true });
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/admin/providers/:id/reject", async (req, res) => {
    try {
      await storage.updateProviderMeta(req.params.id, { verificationStatus: "rejected" });
      await storage.updateUser(req.params.id, { verified: false });
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.get("/api/admin/commissions", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));

      // We need to get all bookings and filter for cash payments
      // Since getBookings requires userId/role, let's add a way to get all bookings or iterate users
      // Actually, storage doesn't have getAllBookings, let's see if we can use getBookings for all providers
      const providers = users.filter(u => u.role === "provider" || u.role === "admin");
      let allBookings: any[] = [];
      for (const p of providers) {
        const bookings = await storage.getBookings(p.id, "provider");
        allBookings = allBookings.concat(bookings);
      }

      // Deduplicate if any (though provider-role bookings should be unique per provider)
      const cashBookings = allBookings
        .filter(b => b.paymentMethod === "cash")
        .map(b => ({
          ...b,
          customerName: userMap.get(b.customerId)?.fullName || "Unknown",
          providerName: userMap.get(b.providerId)?.fullName || "Unknown"
        }));

      res.json(cashBookings);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/admin/commissions/:id/mark-paid", async (req, res) => {
    try {
      const booking = await storage.updateBooking(req.params.id, { commissionStatus: "paid" });
      if (!booking) return res.status(404).json({ message: "Booking not found" });
      res.json(booking);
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

  // ─── Promotions ─────────────────────────────────────────────────────────────

  app.post("/api/promotions", async (req, res) => {
    try {
      const { providerId, level, days, amountPaid } = req.body;
      if (!providerId || !level || !days || !amountPaid) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const promo = await storage.createPromotion({
        providerId,
        level,
        days,
        expiryDate: "",
        amountPaid,
        status: "pending_payment",
        createdAt: new Date().toISOString(),
      });

      res.json(promo);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/promotions/my/:providerId", async (req, res) => {
    try {
      const all = await storage.getAllPromotions();
      const mine = all.filter(p => p.providerId === req.params.providerId);
      res.json(mine);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/admin/promotions", async (req, res) => {
    try {
      const all = await storage.getAllPromotions();
      const enriched = await Promise.all(all.map(async (p) => {
        const provider = await storage.getUser(p.providerId);
        return { ...p, providerName: provider?.fullName || "Unknown", providerEmail: provider?.email || "" };
      }));
      res.json(enriched);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/admin/promotions/:id/activate", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      const adminUser = await storage.getUser(req.session.userId);
      if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ message: "Admin access required" });

      const allPromos = await storage.getAllPromotions();
      const targetPromo = allPromos.find(p => p.id === req.params.id);
      if (!targetPromo) return res.status(404).json({ message: "Promotion not found" });

      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + (targetPromo.days || 30));

      const promo = await storage.updatePromotionStatus(req.params.id, "active");
      if (!promo) return res.status(404).json({ message: "Promotion not found" });

      await storage.updateProviderMeta(promo.providerId, {
        isPromoted: true,
        promotionLevel: promo.level,
        promotionExpiry: expiryDate.toISOString(),
      });

      res.json({ ...promo, expiryDate: expiryDate.toISOString() });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/admin/promotions/:id/reject", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      const adminUser = await storage.getUser(req.session.userId);
      if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ message: "Admin access required" });

      const promo = await storage.updatePromotionStatus(req.params.id, "expired");
      if (!promo) return res.status(404).json({ message: "Promotion not found" });
      res.json(promo);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/admin/pending-services", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      const adminUser = await storage.getUser(req.session.userId);
      if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ message: "Admin access required" });

      const services = await storage.getServices();
      const pending = services.filter(s => s.listingStatus === "pending_approval");
      const enriched = await Promise.all(pending.map(async (s) => {
        const provider = await storage.getUser(s.providerId);
        const meta = await storage.getProviderMeta(s.providerId);
        return {
          ...s,
          providerName: provider?.fullName || "Unknown",
          providerEmail: provider?.email || "",
          verificationStatus: meta?.verificationStatus || "pending",
          documentUrl: meta?.documentUrl || null,
          selfieUrl: meta?.selfieUrl || null,
        };
      }));
      res.json(enriched);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/admin/services/:id/approve", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      const adminUser = await storage.getUser(req.session.userId);
      if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ message: "Admin access required" });

      const service = await storage.updateService(req.params.id, { listingStatus: "approved" } as any);
      if (!service) return res.status(404).json({ message: "Service not found" });
      res.json(service);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/admin/services/:id/reject", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      const adminUser = await storage.getUser(req.session.userId);
      if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ message: "Admin access required" });

      const service = await storage.updateService(req.params.id, { listingStatus: "rejected" } as any);
      if (!service) return res.status(404).json({ message: "Service not found" });
      res.json(service);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ─── Service Packages ─────────────────────────────────────────────────────

  app.get("/api/providers/:id/packages", async (req, res) => {
    try {
      const packages = await platformData.getServicePackages(req.params.id);
      res.json(packages);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/providers/:id/packages", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      if (req.session.userId !== req.params.id) {
        const adminUser = await storage.getUser(req.session.userId);
        if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ message: "Not authorized" });
      }
      const { title, price, description } = req.body;
      if (!title || price == null || !description) {
        return res.status(400).json({ message: "Title, price, and description are required" });
      }
      const pkg = await platformData.createServicePackage({
        providerId: req.params.id,
        title,
        price: Number(price),
        description,
        createdAt: new Date().toISOString(),
      });
      res.json(pkg);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.delete("/api/providers/:id/packages/:pkgId", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      if (req.session.userId !== req.params.id) {
        const adminUser = await storage.getUser(req.session.userId);
        if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ message: "Not authorized" });
      }
      const deleted = await platformData.deleteServicePackage(req.params.pkgId);
      if (!deleted) return res.status(404).json({ message: "Package not found" });
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ─── Live Job Status ──────────────────────────────────────────────────────

  app.patch("/api/bookings/:id/live-status", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      const { status } = req.body;
      const validStatuses = ["on_the_way", "arrived", "in_progress", "completed"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status. Must be one of: " + validStatuses.join(", ") });
      }
      const booking = await storage.getBooking(req.params.id);
      if (!booking) return res.status(404).json({ message: "Booking not found" });
      if (booking.providerId !== req.session.userId) {
        return res.status(403).json({ message: "Only the assigned provider can update job status" });
      }

      liveStatusMap.set(req.params.id, { status, updatedAt: new Date().toISOString() });

      if (status === "completed") {
        await storage.updateBookingStatus(req.params.id, "completed");
      } else if (status === "in_progress") {
        await storage.updateBookingStatus(req.params.id, "in_progress");
      }

      res.json({ bookingId: req.params.id, status, updatedAt: new Date().toISOString() });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.get("/api/bookings/:id/live-status", async (req, res) => {
    const liveStatus = liveStatusMap.get(req.params.id);
    res.json(liveStatus || { status: null, updatedAt: null });
  });

  // ─── Leaderboard ──────────────────────────────────────────────────────────

  app.get("/api/leaderboard/:city", async (req, res) => {
    try {
      const city = req.params.city;
      const allMeta = await storage.getAllProviderMeta();
      const cityProviders = allMeta.filter(m => m.city === city && m.verificationStatus === "approved");

      const leaderboard = await Promise.all(cityProviders.map(async (meta) => {
        const provider = await storage.getUser(meta.providerId);
        if (!provider) return null;
        const bookings = await storage.getBookings(meta.providerId, "provider");
        const completedJobs = bookings.filter(b => b.status === "completed").length;
        return {
          providerId: meta.providerId,
          name: provider.fullName,
          avatar: provider.avatar,
          rating: provider.rating || 0,
          completedJobs,
          city: meta.city,
        };
      }));

      const filtered = leaderboard
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort((a, b) => {
          if (b.completedJobs !== a.completedJobs) return b.completedJobs - a.completedJobs;
          return b.rating - a.rating;
        })
        .slice(0, 10);

      res.json(filtered);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ─── Admin Featured Toggle ────────────────────────────────────────────────

  app.patch("/api/admin/providers/:id/feature", async (req, res) => {
    try {
      if (!req.session?.userId) return res.status(401).json({ message: "Not authenticated" });
      const adminUser = await storage.getUser(req.session.userId);
      if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ message: "Admin access required" });

      const meta = await storage.getProviderMeta(req.params.id);
      const currentFeatured = meta?.isFeatured || false;
      const updated = await storage.updateProviderMeta(req.params.id, { isFeatured: !currentFeatured });
      res.json({ success: true, isFeatured: updated.isFeatured });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  return httpServer;
}
