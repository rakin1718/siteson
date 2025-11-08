// API routes - complete backend implementation
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin, hashPassword, verifyPassword } from "./auth";
import {
  insertCardSchema,
  insertCompanySchema,
  insertTicketCompanySchema,
  insertTicketApplicationSchema,
  insertBannerSchema,
  insertSlidingBannerSchema,
  insertStreamingVerificationSchema,
  insertRewardSchema,
  registerSchema,
  loginSchema,
  insertPageViewSchema,
  insertCardClickSchema,
  socialVerifications,
  insertEventSchema,
  insertEventParticipationSchema,
  minesGameSessions,
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "attached_assets");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage_multer = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now();
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}_${uniqueSuffix}${ext}`);
  },
});

const upload = multer({ 
  storage: storage_multer,
  limits: { 
    fileSize: 100 * 1024 * 1024, // 100MB limit
    fieldSize: 100 * 1024 * 1024,
  },
});

// Helper function to generate 8-digit ticket number
function generateTicketNumber(): string {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware setup
  await setupAuth(app);

  // ============================================
  // AUTH ROUTES
  // ============================================
  
  // Register
  app.post('/api/auth/register', async (req, res) => {
    try {
      const validated = registerSchema.parse(req.body);
      
      // Check if user exists
      const existing = await storage.getUserByEmail(validated.email);
      if (existing) {
        return res.status(400).json({ message: "Bu e-posta adresi zaten kullanılıyor" });
      }
      
      // Hash password and create user
      const hashedPassword = await hashPassword(validated.password);
      const user = await storage.createUser({
        email: validated.email,
        password: hashedPassword,
        phone: validated.phone,
        firstName: validated.firstName,
        lastName: validated.lastName,
        username: validated.username,
        role: 'viewer',
        streamUrl: req.body.streamUrl,
      });
      
      // Set session
      req.session.userId = user.id;
      
      // Check streaming verification for points
      let pointsEarned = 0;
      if (validated.streamUrl && validated.streamUrl.trim()) {
        const activeVerification = await storage.getActiveStreamingVerification();
        if (activeVerification && validated.streamUrl.includes(activeVerification.adminStreamUrl)) {
          // Award points!
          pointsEarned = activeVerification.pointsReward;
          await storage.updateUserPoints(user.id, pointsEarned);
        }
      }
      
      // Get updated user with points
      const updatedUser = await storage.getUser(user.id);
      
      res.json({ 
        user: { 
          id: updatedUser!.id, 
          email: updatedUser!.email, 
          role: updatedUser!.role,
          points: updatedUser!.points,
        },
        pointsEarned,
      });
    } catch (error: any) {
      console.error("Register error:", error);
      // Zod validation hatası için Türkçe mesaj
      if (error.name === 'ZodError') {
        const firstError = error.errors[0];
        return res.status(400).json({ message: firstError.message || "Kayıt bilgileri hatalı" });
      }
      res.status(400).json({ message: "Kayıt başarısız" });
    }
  });
  
  // Login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const validated = loginSchema.parse(req.body);
      
      // Find user by email or username
      const user = await storage.getUserByEmailOrUsername(validated.email);
      if (!user || !user.password) {
        return res.status(401).json({ message: "E-posta/kullanıcı adı veya şifre hatalı" });
      }
      
      // Verify password
      const isValid = await verifyPassword(validated.password, user.password);
      if (!isValid) {
        return res.status(401).json({ message: "E-posta/kullanıcı adı veya şifre hatalı" });
      }
      
      // Set session
      req.session.userId = user.id;
      
      res.json({ user: { id: user.id, email: user.email, role: user.role } });
    } catch (error: any) {
      console.error("Login error:", error);
      // Zod validation hatası için Türkçe mesaj
      if (error.name === 'ZodError') {
        const firstError = error.errors[0];
        return res.status(400).json({ message: firstError.message || "Giriş bilgileri hatalı" });
      }
      res.status(400).json({ message: "Giriş başarısız" });
    }
  });
  
  // Logout
  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
        return res.status(500).json({ message: "Çıkış başarısız" });
      }
      res.clearCookie('connect.sid', { path: '/' });
      res.json({ message: "Çıkış başarılı" });
    });
  });
  
  // Get current user (sanitized - no password hash)
  app.get('/api/auth/user', async (req, res) => {
    try {
      if (!req.session?.userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      // Check Telegram verification status
      const telegramVerification = await storage.getUserVerificationByPlatform(user.id, 'telegram');
      const telegramVerified = telegramVerification?.status === 'approved';
      
      // Remove sensitive fields before sending to client
      const { password, ...sanitizedUser } = user;
      res.json({
        ...sanitizedUser,
        telegramVerified,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Get user points
  app.get('/api/user/points', isAuthenticated, async (req, res) => {
    try {
      const points = await storage.getUserPoints(req.session.userId!);
      res.json(points);
    } catch (error) {
      console.error("Error fetching user points:", error);
      res.status(500).json({ message: "Failed to fetch user points" });
    }
  });

  // ============================================
  // PUBLIC CARD ROUTES
  // ============================================
  app.get("/api/cards", async (_req, res) => {
    try {
      const cards = await storage.getPublishedCards();
      res.json(cards);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/cards/:id/click", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.incrementCardClick(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // ADMIN CARD ROUTES
  // ============================================
  app.get("/api/cards/all", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const cards = await storage.getAllCards();
      res.json(cards);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/cards", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertCardSchema.parse(req.body);
      const card = await storage.createCard(validated);
      res.json(card);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/cards/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const card = await storage.updateCard(id, req.body);
      res.json(card);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/cards/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCard(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // PUBLIC COMPANY ROUTES
  // ============================================
  app.get("/api/companies", async (_req, res) => {
    try {
      const companies = await storage.getActiveCompanies();
      res.json(companies);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // ADMIN COMPANY ROUTES
  // ============================================
  app.get("/api/companies/all", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const companies = await storage.getAllCompanies();
      res.json(companies);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/companies", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertCompanySchema.parse(req.body);
      const company = await storage.createCompany(validated);
      res.json(company);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/companies/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const company = await storage.updateCompany(id, req.body);
      res.json(company);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/companies/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCompany(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // PUBLIC TICKET COMPANY ROUTES
  // ============================================
  app.get("/api/ticket-companies", async (_req, res) => {
    try {
      const companies = await storage.getActiveTicketCompanies();
      res.json(companies);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // ADMIN TICKET COMPANY ROUTES
  // ============================================
  app.get("/api/ticket-companies/all", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const companies = await storage.getAllTicketCompanies();
      res.json(companies);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/ticket-companies", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertTicketCompanySchema.parse(req.body);
      const company = await storage.createTicketCompany(validated);
      res.json(company);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/ticket-companies/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const company = await storage.updateTicketCompany(id, req.body);
      res.json(company);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/ticket-companies/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteTicketCompany(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // TICKET APPLICATION ROUTES
  // ============================================
  app.post("/api/ticket-applications", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const ticketNumber = generateTicketNumber();
      const validated = insertTicketApplicationSchema.parse({
        ...req.body,
        userId,
      });
      const application = await storage.createTicketApplication({
        ...validated,
        ticketNumber,
      } as any);
      res.json(application);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/ticket-applications", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const applications = await storage.getTicketApplicationsByUser(userId);
      res.json(applications);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin ticket application routes (sanitized - no password hashes)
  app.get("/api/admin/ticket-applications", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const applications = await storage.getAllTicketApplications();
      // Sanitize user data - remove password hashes
      const sanitized = applications.map((app: any) => {
        if (app.user) {
          const { password, ...safeUser } = app.user;
          return { ...app, user: safeUser };
        }
        return app;
      });
      res.json(sanitized);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/admin/ticket-applications/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNote } = req.body;
      const application = await storage.updateTicketApplicationStatus(id, status, adminNote);
      
      // Bilet onaylandıysa, otomatik bilet numaraları oluştur
      if (status === 'approved') {
        await storage.createTicketNumbers(id, application.ticketCount);
      }
      
      res.json(application);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/admin/ticket-applications/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteTicketApplication(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // TICKET NUMBERS ROUTES
  // ============================================
  // User: Get own ticket numbers
  app.get("/api/ticket-numbers", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const ticketNumbers = await storage.getTicketNumbersByUser(userId);
      res.json(ticketNumbers);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin: Get ticket numbers by application
  app.get("/api/admin/ticket-numbers/:applicationId", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const applicationId = parseInt(req.params.applicationId);
      const ticketNumbers = await storage.getTicketNumbersByApplication(applicationId);
      res.json(ticketNumbers);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // TICKET SETTINGS ROUTES
  // ============================================
  app.get("/api/ticket-settings", async (_req, res) => {
    try {
      const settings = await storage.getTicketSettings();
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/ticket-settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const settings = await storage.updateTicketSettings(req.body);
      res.json(settings);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // ============================================
  // SITE SETTINGS ROUTES
  // ============================================
  app.get("/api/site-settings", async (_req, res) => {
    try {
      const settings = await storage.getAllSettings();
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.put("/api/site-settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { settings } = req.body;
      const results = [];
      for (const { key, value } of settings) {
        const setting = await storage.setSetting(key, value);
        results.push(setting);
      }
      res.json(results);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // ============================================
  // BANNER ROUTES
  // ============================================
  app.get("/api/banners", async (_req, res) => {
    try {
      const banners = await storage.getActiveBanners();
      res.json(banners);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/banners/all", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const banners = await storage.getAllBanners();
      res.json(banners);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/banners", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertBannerSchema.parse(req.body);
      const banner = await storage.createBanner(validated);
      res.json(banner);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/banners/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const banner = await storage.updateBanner(id, req.body);
      res.json(banner);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/banners/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteBanner(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // SLIDING BANNER ROUTES
  // ============================================
  app.get("/api/sliding-banners", async (_req, res) => {
    try {
      const banners = await storage.getActiveSlidingBanners();
      res.json(banners);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/sliding-banners/all", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const banners = await storage.getAllSlidingBanners();
      res.json(banners);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/sliding-banners", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertSlidingBannerSchema.parse(req.body);
      const banner = await storage.createSlidingBanner(validated);
      res.json(banner);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/sliding-banners/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const banner = await storage.updateSlidingBanner(id, req.body);
      res.json(banner);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/sliding-banners/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteSlidingBanner(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // SITE SETTINGS ROUTES
  // ============================================
  app.get("/api/settings", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const settings = await storage.getAllSettings();
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { key, value } = req.body;
      const setting = await storage.setSetting(key, value);
      res.json(setting);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // ============================================
  // MEDIA ROUTES
  // ============================================
  
  // Upload file
  app.post("/api/upload", isAuthenticated, isAdmin, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Dosya yüklenmedi" });
      }
      
      // Return the URL path to the uploaded file
      const fileUrl = `/attached_assets/${req.file.filename}`;
      res.json({ url: fileUrl });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });
  
  app.get("/api/media", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const media = await storage.getAllMedia();
      res.json(media);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/media/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteMedia(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // STREAMING VERIFICATION ROUTES
  // ============================================
  app.get("/api/streaming-verifications", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const verifications = await storage.getAllStreamingVerifications();
      res.json(verifications);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/streaming-verifications/active", async (_req, res) => {
    try {
      const verification = await storage.getActiveStreamingVerification();
      res.json(verification);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/streaming-verifications", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertStreamingVerificationSchema.parse(req.body);
      const verification = await storage.createStreamingVerification(validated);
      res.json(verification);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/streaming-verifications/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const verification = await storage.updateStreamingVerification(id, req.body);
      res.json(verification);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/streaming-verifications/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteStreamingVerification(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // REWARD ROUTES (MARKET SYSTEM)
  // ============================================
  // Admin: Get all rewards
  app.get("/api/rewards", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const rewards = await storage.getAllRewards();
      res.json(rewards);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Public: Get active rewards
  app.get("/api/rewards/active", async (_req, res) => {
    try {
      const rewards = await storage.getActiveRewards();
      res.json(rewards);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin: Create reward
  app.post("/api/rewards", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertRewardSchema.parse(req.body);
      const reward = await storage.createReward(validated);
      res.json(reward);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Admin: Update reward
  app.patch("/api/rewards/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const reward = await storage.updateReward(id, req.body);
      res.json(reward);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Admin: Delete reward
  app.delete("/api/rewards/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteReward(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // USER REWARD ROUTES (PURCHASES)
  // ============================================
  // User: Purchase reward
  app.post("/api/user-rewards/purchase", isAuthenticated, async (req, res) => {
    try {
      const { rewardId } = req.body;
      const userId = req.session.userId!;
      const purchase = await storage.purchaseReward(userId, rewardId);
      res.json(purchase);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // User: Get own rewards
  app.get("/api/user-rewards", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const userRewards = await storage.getUserRewards(userId);
      res.json(userRewards);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin: Get all user rewards
  app.get("/api/user-rewards/all", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const allRewards = await storage.getAllUserRewards();
      res.json(allRewards);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin: Update user reward status
  app.patch("/api/user-rewards/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNote } = req.body;
      const updated = await storage.updateUserRewardStatus(id, status, adminNote);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // ============================================
  // USER PROFILE ROUTES
  // ============================================
  // Update stream URL (for existing users to claim points)
  app.post("/api/user/update-stream", isAuthenticated, async (req, res) => {
    try {
      const { streamUrl } = req.body;
      const userId = req.session.userId!;
      
      // Update stream URL
      await storage.updateUserStreamUrl(userId, streamUrl);
      
      // Check for points - günlük limit sistemi
      let pointsEarned = 0;
      if (streamUrl && streamUrl.trim()) {
        const activeVerification = await storage.getActiveStreamingVerification();
        if (activeVerification && streamUrl.includes(activeVerification.adminStreamUrl)) {
          const user = await storage.getUser(userId);
          
          // Günlük kontrol: aynı gün + aynı link = puan yok
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          
          let canEarnPoints = true;
          
          if (user?.lastStreamVerificationDate && user?.lastVerifiedStreamUrl) {
            const lastVerificationDate = new Date(user.lastStreamVerificationDate);
            lastVerificationDate.setHours(0, 0, 0, 0);
            
            // Aynı gün içinde VE aynı link ise puan verme
            if (lastVerificationDate.getTime() === today.getTime() && 
                user.lastVerifiedStreamUrl === streamUrl) {
              canEarnPoints = false;
            }
          }
          
          if (canEarnPoints) {
            const currentPoints = await storage.getUserPoints(userId);
            const newPoints = currentPoints + activeVerification.pointsReward;
            await storage.updateUserPoints(userId, newPoints);
            await storage.updateUserStreamVerification(userId, streamUrl, new Date());
            pointsEarned = activeVerification.pointsReward;
          }
        }
      }
      
      const updatedUser = await storage.getUser(userId);
      res.json({ 
        user: {
          id: updatedUser!.id,
          email: updatedUser!.email,
          points: updatedUser!.points,
          streamUrl: updatedUser!.streamUrl,
        },
        pointsEarned 
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // ============================================
  // LEADERBOARD ROUTES
  // ============================================
  // Get top 10 users by points
  app.get("/api/leaderboard", async (_req, res) => {
    try {
      const topUsers = await storage.getTopUsersByPoints(10);
      // Sanitize - don't send passwords
      const sanitized = topUsers.map(u => ({
        username: u.username,
        points: u.points,
      }));
      res.json(sanitized);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // SOCIAL MEDIA VERIFICATION ROUTES
  // ============================================
  
  // Telegram Bot Health Check - botun çalışıp çalışmadığını kontrol et
  app.get("/api/telegram/health", async (_req, res) => {
    try {
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      if (!botToken) {
        return res.status(503).json({ 
          status: 'error', 
          message: 'Bot token not configured' 
        });
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      
      try {
        const response = await fetch(
          `https://api.telegram.org/bot${botToken}/getMe`,
          { signal: controller.signal }
        );
        const data = await response.json();
        
        if (data.ok) {
          res.json({ 
            status: 'healthy', 
            bot: data.result.username,
            uptime: process.uptime(),
          });
        } else {
          res.status(503).json({ 
            status: 'error', 
            message: data.description 
          });
        }
      } catch (error: any) {
        if (error.name === 'AbortError') {
          res.status(503).json({ 
            status: 'timeout', 
            message: 'Telegram API timeout' 
          });
        } else {
          throw error;
        }
      } finally {
        clearTimeout(timeout);
      }
    } catch (error: any) {
      res.status(503).json({ 
        status: 'error', 
        message: error.message 
      });
    }
  });
  
  // Telegram Webhook - bot otomatik yanıt ve kullanıcı kaydı
  app.post("/api/telegram/webhook", async (req, res) => {
    // Önce 200 OK gönder - Telegram webhook protokolü gereği
    res.sendStatus(200);
    
    try {
      const update = req.body;
      
      // Sadece mesajları işle
      if (update.message && update.message.text) {
        const chatId = update.message.chat.id;
        const text = update.message.text.trim();
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        
        if (!botToken) {
          console.log('[Telegram] Bot token not found');
          return;
        }
        
        // 8 haneli kod mu kontrol et
        if (/^\d{8}$/.test(text)) {
          // Bu koda sahip verification kaydını bul ve Telegram bilgilerini kaydet
          const verification = await db
            .select()
            .from(socialVerifications)
            .where(eq(socialVerifications.verificationCode, text))
            .limit(1);
          
          if (verification.length > 0) {
            const telegramUserId = update.message.from.id.toString();
            const telegramUsername = update.message.from.username || update.message.from.first_name;
            
            // Telegram bilgilerini kaydet
            await db.update(socialVerifications)
              .set({
                telegramUserId,
                platformUsername: `@${telegramUsername}`,
                updatedAt: new Date(),
              })
              .where(eq(socialVerifications.verificationCode, text));
            
            console.log(`[Telegram] Verified user: ${telegramUsername} with code ${text}`);
          }
          
          // Background'da mesaj gönder - timeout ile
          const sendMessage = async () => {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000); // 5 saniye timeout
            
            try {
              await fetch(
                `https://api.telegram.org/bot${botToken}/sendMessage`,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    chat_id: chatId,
                    text: `✅ Doğrulama kodunuz alındı!\n\n⏳ Şimdi platformda "Doğrulamayı Kontrol Et" butonuna tıklayın.\n\n📱 Kod: ${text}`,
                  }),
                  signal: controller.signal,
                }
              );
              console.log(`[Telegram] Sent response to chat ${chatId}`);
            } catch (error: any) {
              if (error.name === 'AbortError') {
                console.error('[Telegram] Send message timeout');
              } else {
                console.error('[Telegram] Send message error:', error.message);
              }
            } finally {
              clearTimeout(timeout);
            }
          };
          
          // Fire and forget
          sendMessage().catch(err => console.error('[Telegram] Background send error:', err));
        }
      }
    } catch (error: any) {
      console.error('[Telegram] Webhook error:', error);
    }
  });
  
  // Get user's verifications
  app.get("/api/social-verifications", isAuthenticated, async (req, res) => {
    try {
      const verifications = await storage.getUserVerifications(req.session.userId!);
      res.json(verifications);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Telegram doğrulama başlat - verification code oluştur
  app.post("/api/social-verifications/telegram/init", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: "Kullanıcı bulunamadı" });
      }

      // Daha önce doğrulama yapılmış mı kontrol et
      const existing = await storage.getUserVerificationByPlatform(userId, 'telegram');
      if (existing && existing.status === 'approved') {
        return res.status(400).json({ message: "Telegram hesabınız zaten doğrulandı" });
      }

      // Bot verification modülünden kod oluştur
      const { createPendingVerification } = await import('./telegram/bot');
      const verificationCode = createPendingVerification(user.username, userId);

      // Bot token'dan bot username'ini çıkar
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      if (!botToken) {
        console.error('TELEGRAM_BOT_TOKEN is not set');
        return res.status(500).json({ message: "Telegram Bot yapılandırması eksik" });
      }

      // Bot bilgisini al
      const botInfoResponse = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
      const botInfo = await botInfoResponse.json();
      
      const botUsername = botInfo.ok ? botInfo.result.username : null;
      const botLink = botUsername ? `https://t.me/${botUsername}` : null;
      
      res.json({
        verificationCode,
        botUsername,
        botLink,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Telegram doğrulama kontrol - bot'un kaydettiği bilgileri kontrol et
  app.post("/api/social-verifications/telegram/verify", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;

      // Bot zaten doğrulamayı yapmış mı kontrol et
      const verification = await storage.getUserVerificationByPlatform(userId, 'telegram');
      
      if (verification && verification.status === 'approved') {
        return res.json({
          success: true,
          message: `Telegram hesabınız doğrulandı!`,
          pointsEarned: verification.points || 0,
        });
      }

      return res.json({
        success: false,
        message: "Bot'a henüz kodu göndermediniz. Lütfen 6 haneli kodu Telegram botuna gönderin.",
      });
    } catch (error: any) {
      console.error('Telegram verification error:', error);
      res.status(500).json({ message: error.message });
    }
  });

  // YouTube/Instagram manuel doğrulama başvurusu
  app.post("/api/social-verifications/manual", isAuthenticated, async (req, res) => {
    try {
      const { platform, platformUsername } = req.body;
      const userId = req.session.userId!;

      if (!platform || !platformUsername) {
        return res.status(400).json({ message: "Platform ve kullanıcı adı gerekli" });
      }

      if (!['youtube', 'instagram'].includes(platform)) {
        return res.status(400).json({ message: "Geçersiz platform" });
      }

      // Daha önce doğrulama yapılmış mı kontrol et
      const existing = await storage.getUserVerificationByPlatform(userId, platform);
      if (existing && existing.status === 'approved') {
        return res.status(400).json({ message: `${platform === 'youtube' ? 'YouTube' : 'Instagram'} hesabınız zaten doğrulandı` });
      }
      if (existing && existing.status === 'pending') {
        return res.status(400).json({ message: "Doğrulamanız zaten beklemede" });
      }

      const defaultPoints = platform === 'youtube' ? 100 : 75;

      const verification = await storage.createVerification({
        userId,
        platform,
        platformUsername,
        status: 'pending',
        points: defaultPoints,
      });

      res.json({
        success: true,
        message: "Doğrulama başvurunuz alındı. Admin onayı bekleniyor.",
        verification,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin: Bekleyen doğrulamaları getir
  app.get("/api/admin/social-verifications/pending", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const verifications = await storage.getPendingVerifications();
      res.json(verifications);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin: Doğrulamayı onayla/reddet
  app.patch("/api/admin/social-verifications/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, rejectionReason } = req.body;

      if (!['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ message: "Geçersiz durum" });
      }

      const verification = await db.query.socialVerifications.findFirst({
        where: eq(socialVerifications.id, id),
      });

      if (!verification) {
        return res.status(404).json({ message: "Doğrulama bulunamadı" });
      }

      const points = status === 'approved' ? verification.points : 0;
      const updated = await storage.updateVerificationStatus(id, status, points, rejectionReason);

      // Onaylandıysa puanı kullanıcıya ekle
      if (status === 'approved') {
        await storage.updateUserPoints(verification.userId, points);
      }

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin: Doğrulamayı sil
  app.delete("/api/admin/social-verifications/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);

      const verification = await db.query.socialVerifications.findFirst({
        where: eq(socialVerifications.id, id),
      });

      if (!verification) {
        return res.status(404).json({ message: "Doğrulama bulunamadı" });
      }

      await db.delete(socialVerifications).where(eq(socialVerifications.id, id));

      res.json({ success: true, message: "Doğrulama silindi" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // ANALYTICS ROUTES
  // ============================================
  
  // ================ EVENT ENDPOINTS ================

  // Get all events (admin only)
  app.get("/api/admin/events", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const allEvents = await storage.getAllEvents();
      res.json(allEvents);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get active events (public)
  app.get("/api/events", async (req, res) => {
    try {
      const activeEvents = await storage.getActiveEvents();
      res.json(activeEvents);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get single event with participations (public)
  app.get("/api/events/:id", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEvent(eventId);
      
      if (!event) {
        return res.status(404).json({ message: "Etkinlik bulunamadı" });
      }
      
      const participations = await storage.getEventParticipations(eventId);
      
      res.json({ ...event, participations });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Create event (admin only)
  app.post("/api/admin/events", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertEventSchema.parse(req.body);
      const event = await storage.createEvent(validated);
      res.json(event);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Update event (admin only)
  app.patch("/api/admin/events/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const validated = insertEventSchema.parse(req.body);
      const updated = await storage.updateEvent(eventId, validated);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Delete event (admin only)
  app.delete("/api/admin/events/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      await storage.deleteEvent(eventId);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Participate in event (authenticated users only, requires Telegram verification)
  app.post("/api/events/:id/participate", isAuthenticated, async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const userId = req.session.userId!;
      const { message = "" } = req.body;

      // Check if event exists and is active
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: "Etkinlik bulunamadı" });
      }

      if (!event.isActive) {
        return res.status(400).json({ message: "Bu etkinlik aktif değil" });
      }

      // Check if event is still ongoing (only if dates are set)
      const now = new Date();
      if (event.startDate && now < new Date(event.startDate)) {
        return res.status(400).json({ message: "Etkinlik henüz başlamadı" });
      }
      if (event.endDate && now > new Date(event.endDate)) {
        return res.status(400).json({ message: "Etkinlik süresi doldu" });
      }

      // Check Telegram verification if required
      if (event.requiresTelegramVerification) {
        const telegramVerification = await storage.getUserVerificationByPlatform(userId, 'telegram');
        
        if (!telegramVerification || telegramVerification.status !== 'approved') {
          return res.status(403).json({ 
            message: "Bu etkinliğe katılmak için Telegram hesabınızı doğrulamanız gerekiyor",
            requiresVerification: true
          });
        }
      }

      // Check if already participated
      const existingParticipation = await storage.getUserParticipation(eventId, userId);
      if (existingParticipation) {
        return res.status(400).json({ message: "Bu etkinliğe zaten katıldınız" });
      }

      // Create participation
      const participation = await storage.createParticipation({
        eventId,
        userId,
        message: message.trim(),
      });

      res.json(participation);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get event participations with user details (admin only)
  app.get("/api/admin/events/:id/participations", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const participations = await storage.getEventParticipations(eventId);
      res.json(participations);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Delete participation (admin only)
  app.delete("/api/admin/participations/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const participationId = parseInt(req.params.id);
      await storage.deleteParticipation(participationId);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Check if user has participated in event (authenticated users only)
  app.get("/api/events/:id/participation-status", isAuthenticated, async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const userId = req.session.userId!;
      const participation = await storage.getUserParticipation(eventId, userId);
      res.json({ participated: !!participation });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ================ ANALYTICS ENDPOINTS ================

  // Track page view
  app.post("/api/analytics/page-view", async (req, res) => {
    try {
      const userAgent = req.headers['user-agent'] || '';
      const ipAddress = req.ip || req.socket.remoteAddress || '';
      
      const validated = insertPageViewSchema.parse({
        ...req.body,
        userAgent,
        ipAddress,
      });
      
      await storage.trackPageView(validated);
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Track card click
  app.post("/api/analytics/card-click", async (req, res) => {
    try {
      const userAgent = req.headers['user-agent'] || '';
      const ipAddress = req.ip || req.socket.remoteAddress || '';
      
      const validated = insertCardClickSchema.parse({
        ...req.body,
        userAgent,
        ipAddress,
      });
      
      await storage.trackCardClick(validated);
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Get analytics overview (admin only)
  app.get("/api/analytics/overview", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { period, startDate: startDateStr, endDate: endDateStr } = req.query;
      
      let startDate: Date | undefined;
      let endDate: Date = new Date();
      
      if (startDateStr && endDateStr) {
        startDate = new Date(startDateStr as string);
        endDate = new Date(endDateStr as string);
        
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          return res.status(400).json({ message: "Geçersiz tarih formatı" });
        }
        
        if (startDate > endDate) {
          return res.status(400).json({ message: "Başlangıç tarihi bitiş tarihinden sonra olamaz" });
        }
      } else if (period === 'day') {
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
      } else if (period === 'week') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
      } else if (period === 'month') {
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
      }
      
      const [pageViewsCount, totalPageViews, totalCardClicks] = await Promise.all([
        storage.getPageViewsCount(startDate, endDate),
        storage.getTotalPageViews(),
        storage.getTotalCardClicks(),
      ]);
      
      res.json({
        pageViews: pageViewsCount,
        totalPageViews,
        totalCardClicks,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get card click statistics (admin only)
  app.get("/api/analytics/card-clicks", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { period, startDate: startDateStr, endDate: endDateStr } = req.query;
      
      let startDate: Date | undefined;
      let endDate: Date = new Date();
      
      if (startDateStr && endDateStr) {
        startDate = new Date(startDateStr as string);
        endDate = new Date(endDateStr as string);
        
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          return res.status(400).json({ message: "Geçersiz tarih formatı" });
        }
        
        if (startDate > endDate) {
          return res.status(400).json({ message: "Başlangıç tarihi bitiş tarihinden sonra olamaz" });
        }
      } else if (period === 'day') {
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
      } else if (period === 'week') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
      } else if (period === 'month') {
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
      }
      
      const stats = await storage.getCardClickStats(startDate, endDate);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // GAMES ROUTES - Casino style games
  // ============================================

  // Get all game settings
  app.get("/api/games/settings", async (_req, res) => {
    try {
      const settings = await storage.getAllGameSettings();
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get specific game settings
  app.get("/api/games/:gameType/settings", async (req, res) => {
    try {
      const { gameType } = req.params;
      const settings = await storage.getGameSetting(gameType);
      if (!settings) {
        return res.status(404).json({ message: "Oyun bulunamadı" });
      }
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Update game settings (admin only)
  app.put("/api/games/:gameType/settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { gameType } = req.params;
      const updated = await storage.updateGameSetting(gameType, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Play game - universal endpoint for all games
  app.post("/api/games/:gameType/play", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { gameType } = req.params;
      const { betAmount, gameData } = req.body;

      // Get game settings
      const settings = await storage.getGameSetting(gameType);
      if (!settings || !settings.isActive) {
        return res.status(400).json({ message: "Bu oyun şu anda aktif değil" });
      }

      // Validate bet amount
      if (betAmount < settings.minBet || betAmount > settings.maxBet) {
        return res.status(400).json({ 
          message: `Bahis ${settings.minBet} ile ${settings.maxBet} puan arasında olmalı` 
        });
      }

      // Get user balance
      const currentPoints = await storage.getUserPoints(userId);
      if (currentPoints < betAmount) {
        return res.status(400).json({ message: "Yetersiz bakiye" });
      }

      // Game logic based on game type and RTP
      let result: 'win' | 'lose' | 'draw' = 'lose';
      let winAmount = 0;
      let multiplier = 0;
      let gameResult: any = {};

      const rtpChance = Math.random() * 100;
      const willWin = rtpChance < settings.rtpPercentage;

      if (gameType === 'dice') {
        // Dice game: roll 2 dice, guess odd or even
        // RTP kontrolü: Oyuncu kazanacaksa tahminine uygun, kaybedecekse ters zar at
        const userGuess = gameData?.guess; // 'even' or 'odd'
        
        let dice1: number;
        let dice2: number;
        let total: number;
        let isEven: boolean;
        
        if (willWin) {
          // Kullanıcı kazanmalı - tahminine uygun zar at
          do {
            dice1 = Math.floor(Math.random() * 6) + 1;
            dice2 = Math.floor(Math.random() * 6) + 1;
            total = dice1 + dice2;
            isEven = total % 2 === 0;
          } while (
            (userGuess === 'even' && !isEven) || 
            (userGuess === 'odd' && isEven)
          );
          
          result = 'win';
          multiplier = 200; // 2.00x
          winAmount = Math.floor(betAmount * 2);
        } else {
          // Kullanıcı kaybetmeli - tahminine ters zar at
          do {
            dice1 = Math.floor(Math.random() * 6) + 1;
            dice2 = Math.floor(Math.random() * 6) + 1;
            total = dice1 + dice2;
            isEven = total % 2 === 0;
          } while (
            (userGuess === 'even' && isEven) || 
            (userGuess === 'odd' && !isEven)
          );
          
          result = 'lose';
          multiplier = 0;
          winAmount = 0;
        }
        
        gameResult = { dice1, dice2, total, isEven };
      } else if (gameType === 'wheel') {
        // Wheel game - Frontend ile aynı yapı: [0, 2, 0, 5, 0, 10, 0, 3, 0, 20, 0, 50]
        const wheelSegments = [
          { index: 0, multiplier: 0, weight: 8 },   // 0x
          { index: 1, multiplier: 2, weight: 5 },   // 2x
          { index: 2, multiplier: 0, weight: 8 },   // 0x
          { index: 3, multiplier: 5, weight: 3 },   // 5x
          { index: 4, multiplier: 0, weight: 8 },   // 0x
          { index: 5, multiplier: 10, weight: 2 },  // 10x
          { index: 6, multiplier: 0, weight: 8 },   // 0x
          { index: 7, multiplier: 3, weight: 4 },   // 3x
          { index: 8, multiplier: 0, weight: 8 },   // 0x
          { index: 9, multiplier: 20, weight: 1 },  // 20x
          { index: 10, multiplier: 0, weight: 8 }, // 0x
          { index: 11, multiplier: 50, weight: 0.5 }, // 50x jackpot
        ];
        
        const totalWeight = wheelSegments.reduce((sum, s) => sum + s.weight, 0);
        let random = Math.random() * totalWeight;
        let selectedSegment = wheelSegments[0];
        
        for (const segment of wheelSegments) {
          random -= segment.weight;
          if (random <= 0) {
            selectedSegment = segment;
            break;
          }
        }
        
        // Kazanç hesapla: 0x=0, 2x=bet*2, 3x=bet*3, 5x=bet*5, 10x=bet*10, 20x=bet*20, 50x=bet*50
        multiplier = selectedSegment.multiplier;
        winAmount = Math.floor(betAmount * multiplier);
        result = multiplier > 0 ? 'win' : 'lose';
        gameResult = { multiplier, segmentIndex: selectedSegment.index };
        
      } else if (gameType === 'blackjack') {
        // Simplified blackjack
        const dealCard = () => Math.min(Math.floor(Math.random() * 13) + 1, 10);
        const playerCard1 = dealCard();
        const playerCard2 = dealCard();
        const dealerCard = dealCard();
        const playerTotal = playerCard1 + playerCard2;
        
        gameResult = { playerCard1, playerCard2, dealerCard, playerTotal };
        
        if (playerTotal === 21) {
          if (willWin) {
            result = 'win';
            multiplier = 250; // 2.5x for blackjack
            winAmount = Math.floor(betAmount * 2.5);
          }
        } else if (playerTotal > 16 && playerTotal < 21) {
          if (willWin) {
            result = 'win';
            multiplier = 200; // 2x
            winAmount = betAmount * 2;
          }
        }
        
      } else if (gameType === 'aviator') {
        // Aviator: plane crash game
        const crashPoint = gameData?.cashOutAt || 100; // User cash out point (100 = 1.00x)
        const actualCrash = willWin 
          ? Math.floor(100 + Math.random() * 400) // 1.00x - 5.00x
          : Math.floor(100 + Math.random() * (crashPoint - 100)); // Crash before cashout
        
        gameResult = { crashPoint: actualCrash, userCashOut: crashPoint };
        
        if (crashPoint <= actualCrash) {
          result = 'win';
          multiplier = crashPoint;
          winAmount = Math.floor(betAmount * (multiplier / 100));
        }
      }

      // Update user balance
      const newBalance = currentPoints - betAmount + winAmount;
      await storage.updateUserPoints(userId, newBalance);

      // Save game history
      await storage.createGameHistory({
        userId,
        gameType,
        betAmount,
        winAmount,
        multiplier,
        gameData: gameResult,
        result,
        balanceBefore: currentPoints,
        balanceAfter: newBalance,
      });

      res.json({
        result,
        winAmount,
        multiplier: multiplier / 100, // Convert to decimal (200 -> 2.00)
        gameData: gameResult,
        newBalance,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get user game history
  app.get("/api/games/history", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const history = await storage.getUserGameHistory(userId, limit);
      res.json(history);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get game history by type (admin only)
  app.get("/api/games/:gameType/history", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { gameType } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const history = await storage.getGameHistory(gameType, limit);
      res.json(history);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // BLACKJACK SPECIFIC ENDPOINTS
  // ============================================
  
  interface PlayingCard {
    value: number; // 1-13
    suit: string;
    display: string;
  }

  interface BlackjackGameState {
    betAmount: number;
    playerCards: PlayingCard[];
    dealerCards: PlayingCard[];
    deck: PlayingCard[];
    isDoubled: boolean;
  }

  const createDeck = (): PlayingCard[] => {
    const suits = ['♠', '♥', '♦', '♣'];
    const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const deck: PlayingCard[] = [];

    for (const suit of suits) {
      for (let i = 0; i < values.length; i++) {
        deck.push({
          value: i + 1,
          suit,
          display: values[i],
        });
      }
    }

    // Shuffle
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    return deck;
  };

  const calculateHandValue = (cards: PlayingCard[]): number => {
    let total = 0;
    let aces = 0;

    cards.forEach(card => {
      if (card.value === 1) {
        aces++;
        total += 11;
      } else if (card.value > 10) {
        total += 10;
      } else {
        total += card.value;
      }
    });

    while (total > 21 && aces > 0) {
      total -= 10;
      aces--;
    }

    return total;
  };

  app.post("/api/games/blackjack/deal", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { betAmount } = req.body;

      const settings = await storage.getGameSetting('blackjack');
      if (!settings || !settings.isActive) {
        return res.status(400).json({ message: 'Oyun şu anda aktif değil' });
      }

      if (betAmount < settings.minBet || betAmount > settings.maxBet) {
        return res.status(400).json({ message: `Bahis ${settings.minBet} ile ${settings.maxBet} arasında olmalı` });
      }

      const user = await storage.getUser(userId);
      if (!user || user.points < betAmount) {
        return res.status(400).json({ message: 'Yetersiz bakiye' });
      }

      // Deduct bet from user
      await storage.updateUserPoints(userId, user.points - betAmount);

      // Create new deck and deal cards
      const deck = createDeck();
      const playerCards = [deck.pop()!, deck.pop()!];
      const dealerCards = [deck.pop()!, deck.pop()!];

      // Store game state in session
      const gameState: BlackjackGameState = {
        betAmount,
        playerCards,
        dealerCards,
        deck,
        isDoubled: false,
      };
      (req.session as any).blackjackGame = gameState;

      res.json({ playerCards, dealerCards });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/games/blackjack/hit", isAuthenticated, async (req, res) => {
    try {
      const gameState: BlackjackGameState = (req.session as any).blackjackGame;
      if (!gameState) {
        return res.status(400).json({ message: 'Aktif oyun bulunamadı' });
      }

      const newCard = gameState.deck.pop()!;
      gameState.playerCards.push(newCard);
      (req.session as any).blackjackGame = gameState;

      res.json({ playerCards: gameState.playerCards });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/games/blackjack/stand", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const gameState: BlackjackGameState = (req.session as any).blackjackGame;
      if (!gameState) {
        return res.status(400).json({ message: 'Aktif oyun bulunamadı' });
      }

      // Dealer plays: hit until 17 or more
      while (calculateHandValue(gameState.dealerCards) < 17) {
        gameState.dealerCards.push(gameState.deck.pop()!);
      }

      const playerValue = calculateHandValue(gameState.playerCards);
      const dealerValue = calculateHandValue(gameState.dealerCards);

      const user = await storage.getUser(userId);
      const balanceBefore = user!.points;

      let result: 'win' | 'lose' | 'push';
      let winAmount = 0;
      let multiplier = 0;

      if (playerValue > 21) {
        result = 'lose';
      } else if (dealerValue > 21) {
        result = 'win';
        winAmount = gameState.betAmount * 2;
        multiplier = 200;
      } else if (playerValue > dealerValue) {
        result = 'win';
        winAmount = gameState.betAmount * 2;
        multiplier = 200;
      } else if (playerValue < dealerValue) {
        result = 'lose';
      } else {
        result = 'push';
        winAmount = gameState.betAmount;
        multiplier = 100;
      }

      // Update balance
      const newBalance = balanceBefore + winAmount;
      await storage.updateUserPoints(userId, newBalance);

      // Record game history
      await storage.createGameHistory({
        userId,
        gameType: 'blackjack',
        betAmount: gameState.betAmount,
        winAmount,
        multiplier,
        gameData: {
          playerCards: gameState.playerCards,
          dealerCards: gameState.dealerCards,
          playerValue,
          dealerValue,
        },
        result,
        balanceBefore,
        balanceAfter: newBalance,
      });

      // Clear game state
      delete (req.session as any).blackjackGame;

      res.json({ dealerCards: gameState.dealerCards, result, winAmount });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // AVIATOR SPECIFIC ENDPOINTS
  // ============================================
  
  interface AviatorGameState {
    betAmount: number;
    crashPoint: number; // Stored as integer (250 = 2.50x)
  }

  app.post("/api/games/aviator/start", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { betAmount } = req.body;

      const settings = await storage.getGameSetting('aviator');
      if (!settings || !settings.isActive) {
        return res.status(400).json({ message: 'Oyun şu anda aktif değil' });
      }

      if (betAmount < settings.minBet || betAmount > settings.maxBet) {
        return res.status(400).json({ message: `Bahis ${settings.minBet} ile ${settings.maxBet} arasında olmalı` });
      }

      const user = await storage.getUser(userId);
      if (!user || user.points < betAmount) {
        return res.status(400).json({ message: 'Yetersiz bakiye' });
      }

      // Deduct bet
      await storage.updateUserPoints(userId, user.points - betAmount);

      // Generate crash point using RTP
      const rtpPercentage = settings.rtpPercentage;
      const shouldWin = Math.random() * 100 < rtpPercentage;
      
      let crashPoint: number;
      if (shouldWin) {
        // Win: crash between 1.50x to 5.00x
        crashPoint = Math.floor((150 + Math.random() * 350));
      } else {
        // Lose: crash between 1.01x to 1.80x
        crashPoint = Math.floor((101 + Math.random() * 79));
      }

      const gameState: AviatorGameState = {
        betAmount,
        crashPoint,
      };
      (req.session as any).aviatorGame = gameState;

      res.json({ crashPoint });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/games/aviator/cashout", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { multiplier } = req.body; // Multiplier as integer (250 = 2.50x)
      
      const gameState: AviatorGameState = (req.session as any).aviatorGame;
      if (!gameState) {
        return res.status(400).json({ message: 'Aktif oyun bulunamadı' });
      }

      const user = await storage.getUser(userId);
      const balanceBefore = user!.points;

      let result: 'win' | 'lose';
      let winAmount = 0;

      if (multiplier < gameState.crashPoint) {
        // Successfully cashed out before crash
        result = 'win';
        winAmount = Math.floor((gameState.betAmount * multiplier) / 100);
      } else {
        // Tried to cash out after crash
        result = 'lose';
        winAmount = 0;
      }

      const newBalance = balanceBefore + winAmount;
      await storage.updateUserPoints(userId, newBalance);

      await storage.createGameHistory({
        userId,
        gameType: 'aviator',
        betAmount: gameState.betAmount,
        winAmount,
        multiplier: multiplier,
        gameData: {
          crashPoint: gameState.crashPoint,
          cashedOutAt: multiplier,
        },
        result,
        balanceBefore,
        balanceAfter: newBalance,
      });

      delete (req.session as any).aviatorGame;

      res.json({ 
        result, 
        winAmount, 
        crashPoint: gameState.crashPoint,
        cashedOutAt: multiplier / 100
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/games/blackjack/double", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const gameState: BlackjackGameState = (req.session as any).blackjackGame;
      if (!gameState) {
        return res.status(400).json({ message: 'Aktif oyun bulunamadı' });
      }

      if (gameState.playerCards.length !== 2) {
        return res.status(400).json({ message: 'Double sadece ilk 2 kartla yapılabilir' });
      }

      const user = await storage.getUser(userId);
      if (!user || user.points < gameState.betAmount) {
        return res.status(400).json({ message: 'Double için yetersiz bakiye' });
      }

      // Deduct additional bet
      await storage.updateUserPoints(userId, user.points - gameState.betAmount);
      gameState.betAmount *= 2;
      gameState.isDoubled = true;

      // Hit once
      gameState.playerCards.push(gameState.deck.pop()!);

      // Dealer plays
      while (calculateHandValue(gameState.dealerCards) < 17) {
        gameState.dealerCards.push(gameState.deck.pop()!);
      }

      const playerValue = calculateHandValue(gameState.playerCards);
      const dealerValue = calculateHandValue(gameState.dealerCards);

      const balanceBefore = user.points;

      let result: 'win' | 'lose' | 'push';
      let winAmount = 0;
      let multiplier = 0;

      if (playerValue > 21) {
        result = 'lose';
      } else if (dealerValue > 21) {
        result = 'win';
        winAmount = gameState.betAmount * 2;
        multiplier = 200;
      } else if (playerValue > dealerValue) {
        result = 'win';
        winAmount = gameState.betAmount * 2;
        multiplier = 200;
      } else if (playerValue < dealerValue) {
        result = 'lose';
      } else {
        result = 'push';
        winAmount = gameState.betAmount;
        multiplier = 100;
      }

      const newBalance = balanceBefore + winAmount;
      await storage.updateUserPoints(userId, newBalance);

      await storage.createGameHistory({
        userId,
        gameType: 'blackjack',
        betAmount: gameState.betAmount,
        winAmount,
        multiplier,
        gameData: {
          playerCards: gameState.playerCards,
          dealerCards: gameState.dealerCards,
          playerValue,
          dealerValue,
          doubled: true,
        },
        result,
        balanceBefore,
        balanceAfter: newBalance,
      });

      delete (req.session as any).blackjackGame;

      res.json({ playerCards: gameState.playerCards, dealerCards: gameState.dealerCards, result, winAmount });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // MINES GAME ROUTES
  // ============================================
  
  app.post("/api/games/mines/start", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { betAmount, mineCount } = req.body;

      const settings = await storage.getGameSetting('mines');
      if (!settings || !settings.isActive) {
        return res.status(400).json({ message: 'Oyun şu anda aktif değil' });
      }

      if (betAmount < settings.minBet || betAmount > settings.maxBet) {
        return res.status(400).json({ message: `Bahis ${settings.minBet} ile ${settings.maxBet} arasında olmalı` });
      }

      const user = await storage.getUser(userId);
      if (!user || user.points < betAmount) {
        return res.status(400).json({ message: 'Yetersiz bakiye' });
      }

      // Deduct bet
      await storage.updateUserPoints(userId, user.points - betAmount);

      // Generate random mine positions
      const allPositions = Array.from({ length: 25 }, (_, i) => i);
      const minePositions: number[] = [];
      for (let i = 0; i < mineCount; i++) {
        const randomIndex = Math.floor(Math.random() * allPositions.length);
        minePositions.push(allPositions[randomIndex]);
        allPositions.splice(randomIndex, 1);
      }

      const sessionId = `mines_${userId}_${Date.now()}`;
      
      await db.insert(minesGameSessions).values({
        id: sessionId,
        userId,
        betAmount,
        mineCount,
        minePositions: minePositions as any,
        revealedTiles: [] as any,
        isActive: true,
        currentMultiplier: 100,
      });

      res.json({ sessionId });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/games/mines/reveal", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { sessionId, position } = req.body;

      const session = await db.query.minesGameSessions.findFirst({
        where: (sessions, { eq, and }) => and(
          eq(sessions.id, sessionId),
          eq(sessions.userId, userId),
          eq(sessions.isActive, true)
        ),
      });

      if (!session) {
        return res.status(400).json({ message: 'Aktif oyun bulunamadı' });
      }

      const mines = session.minePositions as unknown as number[];
      const revealed = session.revealedTiles as unknown as number[];

      if (mines.includes(position)) {
        // Hit a mine - game over
        await db.update(minesGameSessions)
          .set({ isActive: false })
          .where(eq(minesGameSessions.id, sessionId));

        const balanceAfter = (await storage.getUser(userId))!.points;

        await storage.createGameHistory({
          userId,
          gameType: 'mines',
          betAmount: session.betAmount,
          winAmount: 0,
          multiplier: 0,
          gameData: {
            mineCount: session.mineCount,
            revealedCount: revealed.length,
            hitMine: position,
          },
          result: 'lose',
          balanceBefore: balanceAfter + session.betAmount,
          balanceAfter,
        });

        return res.json({ result: 'mine', position, allMines: mines });
      }

      // Safe tile revealed
      revealed.push(position);
      
      // Calculate new multiplier based on revealed tiles and mine count
      const safeCount = 25 - session.mineCount;
      const revealedCount = revealed.length;
      const baseMultiplier = 1 + (revealedCount / safeCount) * (session.mineCount * 0.4);
      const multiplier = Math.floor(baseMultiplier * 100);

      await db.update(minesGameSessions)
        .set({ 
          revealedTiles: revealed as any,
          currentMultiplier: multiplier
        })
        .where(eq(minesGameSessions.id, sessionId));

      res.json({ result: 'safe', position, multiplier, revealedCount });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/games/mines/cashout", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { sessionId } = req.body;

      const session = await db.query.minesGameSessions.findFirst({
        where: (sessions, { eq, and }) => and(
          eq(sessions.id, sessionId),
          eq(sessions.userId, userId),
          eq(sessions.isActive, true)
        ),
      });

      if (!session) {
        return res.status(400).json({ message: 'Aktif oyun bulunamadı' });
      }

      const mines = session.minePositions as unknown as number[];
      const revealed = session.revealedTiles as unknown as number[];

      if (revealed.length === 0) {
        return res.status(400).json({ message: 'En az bir kare açmalısınız' });
      }

      const winAmount = Math.floor((session.betAmount * session.currentMultiplier) / 100);
      const user = await storage.getUser(userId);
      const balanceBefore = user!.points;
      const newBalance = balanceBefore + winAmount;

      await storage.updateUserPoints(userId, newBalance);

      await db.update(minesGameSessions)
        .set({ isActive: false })
        .where(eq(minesGameSessions.id, sessionId));

      await storage.createGameHistory({
        userId,
        gameType: 'mines',
        betAmount: session.betAmount,
        winAmount,
        multiplier: session.currentMultiplier,
        gameData: {
          mineCount: session.mineCount,
          revealedCount: revealed.length,
          cashedOut: true,
        },
        result: 'win',
        balanceBefore,
        balanceAfter: newBalance,
      });

      res.json({ result: 'win', winAmount, allMines: mines });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
