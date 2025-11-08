import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  serial,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table - Traditional auth with email/password/phone
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  username: varchar("username").unique(), // Kullanıcı adı
  password: varchar("password"), // Hashed password - nullable for migration
  phone: varchar("phone"), // Telefon numarası
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").notNull().default('viewer'), // super_admin, editor, viewer
  points: integer("points").notNull().default(1000), // Kayıt bonusu 1000 puan
  streamUrl: text("stream_url"), // Kullanıcının yayın linki
  lastVerifiedStreamUrl: text("last_verified_stream_url"), // Son doğrulanan link
  lastStreamVerificationDate: timestamp("last_stream_verification_date"), // Son doğrulama tarihi
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Auth schemas
export const registerSchema = z.object({
  username: z.string().min(3, "Kullanıcı adı en az 3 karakter olmalı"),
  email: z.string().email("Geçerli bir email adresi girin"),
  password: z.string().min(6, "Şifre en az 6 karakter olmalı"),
  phone: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  streamUrl: z.string().url("Geçerli bir URL girin").optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().min(1, "E-posta veya kullanıcı adı gerekli"),
  password: z.string().min(1, "Şifre gerekli"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Cards table - promotional cards displayed on the homepage
export const cards = pgTable("cards", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(), // Üst Başlık
  subtitle: text("subtitle"), // Alt Başlık
  logoUrl: text("logo_url"), // Logo URL
  logoSize: varchar("logo_size").default('medium'), // small (48x96), medium (64x128), large (80x160)
  link: text("link").notNull(), // Redirect link
  linkTarget: varchar("link_target").notNull().default('_blank'), // _blank or _self
  backgroundColor: varchar("background_color"), // Hex color
  backgroundImageUrl: text("background_image_url"), // Background image URL
  status: varchar("status").notNull().default('published'), // published, draft, hidden
  sortOrder: integer("sort_order").notNull().default(0),
  category: varchar("category"), // Etiket/Kategori
  visibleFrom: timestamp("visible_from"), // Zamanlı görünürlük başlangıç
  visibleTo: timestamp("visible_to"), // Zamanlı görünürlük bitiş
  showOnMobile: boolean("show_on_mobile").notNull().default(true),
  showOnDesktop: boolean("show_on_desktop").notNull().default(true),
  customCssClass: text("custom_css_class"), // Özel CSS class
  clickCount: integer("click_count").notNull().default(0), // Analytics
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCardSchema = createInsertSchema(cards).omit({
  id: true,
  clickCount: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCard = z.infer<typeof insertCardSchema>;
export type Card = typeof cards.$inferSelect;

// Companies table - logo marquee banner companies
export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  logoUrl: text("logo_url").notNull(),
  websiteUrl: text("website_url"),
  logoSize: varchar("logo_size").default('medium'), // small, medium, large
  logoFit: varchar("logo_fit").default('contain'), // contain, cover, fill
  status: varchar("status").notNull().default('active'), // active, inactive
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

// Ticket Companies table - companies for ticket system only
export const ticketCompanies = pgTable("ticket_companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  logoSize: varchar("logo_size").default('medium'), // small (48x96), medium (64x128), large (80x160)
  contentImage: text("content_image"), // Logo altında tam boyut görsel
  contentImageSize: varchar("content_image_size").default('large'), // small, medium, large
  websiteUrl: text("website_url"),
  ticketPrice: integer("ticket_price").notNull().default(500), // Bilet başına fiyat (firma bazlı)
  status: varchar("status").notNull().default('active'), // active, inactive
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTicketCompanySchema = createInsertSchema(ticketCompanies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTicketCompany = z.infer<typeof insertTicketCompanySchema>;
export type TicketCompany = typeof ticketCompanies.$inferSelect;

// Ticket applications table
export const ticketApplications = pgTable("ticket_applications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  ticketCompanyId: integer("ticket_company_id").notNull().references(() => ticketCompanies.id),
  username: text("username").notNull(), // Kullanıcı adı for the betting company
  investmentAmount: integer("investment_amount").notNull(), // Yatırım tutarı
  ticketCount: integer("ticket_count").notNull(), // Auto-calculated
  status: varchar("status").notNull().default('pending'), // pending, approved, rejected
  adminNote: text("admin_note"), // Admin's note for approval/rejection
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTicketApplicationSchema = createInsertSchema(ticketApplications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTicketApplication = z.infer<typeof insertTicketApplicationSchema>;
export type TicketApplication = typeof ticketApplications.$inferSelect;

// Ticket Numbers table - her bilet için benzersiz numara
export const ticketNumbers = pgTable("ticket_numbers", {
  id: serial("id").primaryKey(),
  ticketApplicationId: integer("ticket_application_id").notNull().references(() => ticketApplications.id, { onDelete: 'cascade' }),
  ticketNumber: varchar("ticket_number", { length: 8 }).notNull().unique(), // 8 haneli benzersiz numara
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTicketNumberSchema = createInsertSchema(ticketNumbers).omit({
  id: true,
  createdAt: true,
});

export type InsertTicketNumber = z.infer<typeof insertTicketNumberSchema>;
export type TicketNumber = typeof ticketNumbers.$inferSelect;

// Relations
export const ticketApplicationsRelations = relations(ticketApplications, ({ one, many }) => ({
  user: one(users, {
    fields: [ticketApplications.userId],
    references: [users.id],
  }),
  ticketCompany: one(ticketCompanies, {
    fields: [ticketApplications.ticketCompanyId],
    references: [ticketCompanies.id],
  }),
  ticketNumbers: many(ticketNumbers),
}));

export const ticketNumbersRelations = relations(ticketNumbers, ({ one }) => ({
  ticketApplication: one(ticketApplications, {
    fields: [ticketNumbers.ticketApplicationId],
    references: [ticketApplications.id],
  }),
}));

// Site settings table - global configuration
export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  key: varchar("key").notNull().unique(),
  value: text("value"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSiteSettingSchema = createInsertSchema(siteSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertSiteSetting = z.infer<typeof insertSiteSettingSchema>;
export type SiteSetting = typeof siteSettings.$inferSelect;

// Media library table
export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: varchar("mime_type").notNull(),
  size: integer("size").notNull(), // File size in bytes
  url: text("url").notNull(),
  uploadedBy: varchar("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMediaSchema = createInsertSchema(media).omit({
  id: true,
  createdAt: true,
});

export type InsertMedia = z.infer<typeof insertMediaSchema>;
export type Media = typeof media.$inferSelect;

// Social Media Verifications table
export const socialVerifications = pgTable("social_verifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  platform: varchar("platform").notNull(), // telegram, youtube, instagram
  platformUsername: text("platform_username").notNull(), // Kullanıcının girdiği username
  verificationCode: varchar("verification_code"), // Bot doğrulama için benzersiz kod
  telegramUserId: varchar("telegram_user_id"), // Telegram numeric user ID
  status: varchar("status").notNull().default('pending'), // pending, approved, rejected
  points: integer("points").notNull().default(0), // Kazanılan puan
  verifiedAt: timestamp("verified_at"),
  rejectionReason: text("rejection_reason"), // Red nedeni
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSocialVerificationSchema = createInsertSchema(socialVerifications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSocialVerification = z.infer<typeof insertSocialVerificationSchema>;
export type SocialVerification = typeof socialVerifications.$inferSelect;

// Ticket system settings (specific settings for ticket calculations)
export const ticketSettings = pgTable("ticket_settings", {
  id: serial("id").primaryKey(),
  ticketPrice: integer("ticket_price").notNull().default(500), // 1 Bilet = 500₺
  minimumInvestment: integer("minimum_investment").notNull().default(100),
  infoMessage: text("info_message").notNull().default('1 Bilet = 500₺'),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTicketSettingSchema = createInsertSchema(ticketSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertTicketSetting = z.infer<typeof insertTicketSettingSchema>;
export type TicketSetting = typeof ticketSettings.$inferSelect;

// Banner/Slider images table (for main page slider)
export const banners = pgTable("banners", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  imageSize: varchar("image_size").default('large'), // small (300x150), medium (600x300), large (1200x600)
  link: text("link"),
  linkTarget: varchar("link_target").notNull().default('_blank'),
  title: text("title"),
  subtitle: text("subtitle"),
  sortOrder: integer("sort_order").notNull().default(0),
  status: varchar("status").notNull().default('active'), // active, inactive
  objectFit: varchar("object_fit").notNull().default('cover'), // cover, contain
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBannerSchema = createInsertSchema(banners).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBanner = z.infer<typeof insertBannerSchema>;
export type Banner = typeof banners.$inferSelect;

// Sliding Banners table (for marquee-style banners at top)
export const slidingBanners = pgTable("sliding_banners", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  imageSize: varchar("image_size").default('medium'), // small (200x100), medium (400x200), large (800x400)
  link: text("link"),
  linkTarget: varchar("link_target").notNull().default('_blank'),
  buttonText: text("button_text"), // Sağda görünecek buton metni
  sortOrder: integer("sort_order").notNull().default(0),
  status: varchar("status").notNull().default('active'), // active, inactive
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSlidingBannerSchema = createInsertSchema(slidingBanners).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSlidingBanner = z.infer<typeof insertSlidingBannerSchema>;
export type SlidingBanner = typeof slidingBanners.$inferSelect;

// Streaming verification settings - for daily points system
export const streamingVerifications = pgTable("streaming_verifications", {
  id: serial("id").primaryKey(),
  adminStreamUrl: text("admin_stream_url").notNull(), // Admin tarafından tanımlanan stream link
  isActive: boolean("is_active").notNull().default(true),
  pointsReward: integer("points_reward").notNull().default(100),
  description: text("description"), // Açıklama
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertStreamingVerificationSchema = createInsertSchema(streamingVerifications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertStreamingVerification = z.infer<typeof insertStreamingVerificationSchema>;
export type StreamingVerification = typeof streamingVerifications.$inferSelect;

// Rewards table - Market system for users to spend points
export const rewards = pgTable("rewards", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  imageSize: varchar("image_size").default('medium'), // small (200x200), medium (400x400), large (800x800)
  pointsCost: integer("points_cost").notNull(), // Kaç puan gerekiyor
  isActive: boolean("is_active").notNull().default(true),
  stock: integer("stock"), // Stok sayısı (null = sınırsız)
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertRewardSchema = createInsertSchema(rewards).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertReward = z.infer<typeof insertRewardSchema>;
export type Reward = typeof rewards.$inferSelect;

// User rewards table - Track user reward purchases
export const userRewards = pgTable("user_rewards", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  rewardId: integer("reward_id").notNull().references(() => rewards.id, { onDelete: "cascade" }),
  pointsSpent: integer("points_spent").notNull(), // Snapshot of points at purchase time
  status: varchar("status").notNull().default('claimed'), // claimed, pending, delivered
  adminNote: text("admin_note"), // Admin can add delivery notes
  purchasedAt: timestamp("purchased_at").defaultNow(),
});

export const insertUserRewardSchema = createInsertSchema(userRewards).omit({
  id: true,
  purchasedAt: true,
});

export type InsertUserReward = z.infer<typeof insertUserRewardSchema>;
export type UserReward = typeof userRewards.$inferSelect;

// Relations
export const userRewardsRelations = relations(userRewards, ({ one }) => ({
  user: one(users, {
    fields: [userRewards.userId],
    references: [users.id],
  }),
  reward: one(rewards, {
    fields: [userRewards.rewardId],
    references: [rewards.id],
  }),
}));

// Page views table - Track site visits
export const pageViews = pgTable("page_views", {
  id: serial("id").primaryKey(),
  path: varchar("path").notNull(), // URL path visited
  userAgent: text("user_agent"), // Browser/device info
  ipAddress: varchar("ip_address"), // Visitor IP (hashed for privacy)
  referrer: text("referrer"), // Where they came from
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPageViewSchema = createInsertSchema(pageViews).omit({
  id: true,
  createdAt: true,
});

export type InsertPageView = z.infer<typeof insertPageViewSchema>;
export type PageView = typeof pageViews.$inferSelect;

// Card clicks table - Track individual card clicks with timestamp
export const cardClicks = pgTable("card_clicks", {
  id: serial("id").primaryKey(),
  cardId: integer("card_id").notNull().references(() => cards.id, { onDelete: "cascade" }),
  userAgent: text("user_agent"), // Browser/device info
  ipAddress: varchar("ip_address"), // Visitor IP (hashed for privacy)
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCardClickSchema = createInsertSchema(cardClicks).omit({
  id: true,
  createdAt: true,
});

export type InsertCardClick = z.infer<typeof insertCardClickSchema>;
export type CardClick = typeof cardClicks.$inferSelect;

// Relations for card clicks
export const cardClicksRelations = relations(cardClicks, ({ one }) => ({
  card: one(cards, {
    fields: [cardClicks.cardId],
    references: [cards.id],
  }),
}));

// Events table - Admin creates events for users to participate
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  photoUrl: text("photo_url"),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  isActive: boolean("is_active").notNull().default(true),
  requiresTelegramVerification: boolean("requires_telegram_verification").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEventSchema = createInsertSchema(events)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    startDate: z.string().or(z.date()).transform((val) => {
      if (!val || val === '') return undefined;
      return typeof val === 'string' ? new Date(val) : val;
    }).optional(),
    endDate: z.string().or(z.date()).transform((val) => {
      if (!val || val === '') return undefined;
      return typeof val === 'string' ? new Date(val) : val;
    }).optional(),
    photoUrl: z.string().optional(),
  });

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;

// Event Participations table - User participations in events
export const eventParticipations = pgTable("event_participations", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id),
  message: text("message").notNull(), // User's participation message
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertEventParticipationSchema = createInsertSchema(eventParticipations).omit({
  id: true,
  createdAt: true,
});

export type InsertEventParticipation = z.infer<typeof insertEventParticipationSchema>;
export type EventParticipation = typeof eventParticipations.$inferSelect;

// Relations for events
export const eventsRelations = relations(events, ({ many }) => ({
  participations: many(eventParticipations),
}));

export const eventParticipationsRelations = relations(eventParticipations, ({ one }) => ({
  event: one(events, {
    fields: [eventParticipations.eventId],
    references: [events.id],
  }),
  user: one(users, {
    fields: [eventParticipations.userId],
    references: [users.id],
  }),
}));

// ============================================
// GAMES SYSTEM - Casino style games with RTP
// ============================================

// Game Settings table - Admin configurable settings for each game
export const gameSettings = pgTable("game_settings", {
  id: serial("id").primaryKey(),
  gameType: varchar("game_type").notNull().unique(), // dice, wheel, blackjack, aviator
  gameName: text("game_name").notNull(), // Display name
  rtpPercentage: integer("rtp_percentage").notNull().default(95), // Return to Player %
  minBet: integer("min_bet").notNull().default(10), // Minimum bet in points
  maxBet: integer("max_bet").notNull().default(1000), // Maximum bet in points
  isActive: boolean("is_active").notNull().default(true), // Game active/disabled
  houseEdge: integer("house_edge").notNull().default(5), // 100 - RTP
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertGameSettingSchema = createInsertSchema(gameSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertGameSetting = z.infer<typeof insertGameSettingSchema>;
export type GameSetting = typeof gameSettings.$inferSelect;

// Game History table - Track all game plays and results
export const gameHistory = pgTable("game_history", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  gameType: varchar("game_type").notNull(), // dice, wheel, blackjack, aviator
  betAmount: integer("bet_amount").notNull(), // Points wagered
  winAmount: integer("win_amount").notNull().default(0), // Points won (0 if lost)
  multiplier: integer("multiplier").notNull().default(0), // Win multiplier (2x, 5x, etc) - stored as integer (200 = 2.00x)
  gameData: jsonb("game_data"), // Game-specific data (dice result, card hands, etc)
  result: varchar("result").notNull(), // win, lose, draw
  balanceBefore: integer("balance_before").notNull(), // User balance before game
  balanceAfter: integer("balance_after").notNull(), // User balance after game
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertGameHistorySchema = createInsertSchema(gameHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertGameHistory = z.infer<typeof insertGameHistorySchema>;
export type GameHistory = typeof gameHistory.$inferSelect;

// Relations for games
export const gameHistoryRelations = relations(gameHistory, ({ one }) => ({
  user: one(users, {
    fields: [gameHistory.userId],
    references: [users.id],
  }),
}));

// Mines Game Sessions - Active game sessions for mines game
export const minesGameSessions = pgTable("mines_game_sessions", {
  id: varchar("id").primaryKey(), // UUID
  userId: varchar("user_id").notNull().references(() => users.id),
  betAmount: integer("bet_amount").notNull(),
  mineCount: integer("mine_count").notNull(), // Number of mines on board
  minePositions: jsonb("mine_positions").notNull(), // Array of mine positions [0-24]
  revealedTiles: jsonb("revealed_tiles").notNull().default('[]'), // Array of revealed safe tiles
  isActive: boolean("is_active").notNull().default(true),
  currentMultiplier: integer("current_multiplier").notNull().default(100), // 100 = 1.00x
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMinesGameSessionSchema = createInsertSchema(minesGameSessions).omit({
  createdAt: true,
});

export type InsertMinesGameSession = z.infer<typeof insertMinesGameSessionSchema>;
export type MinesGameSession = typeof minesGameSessions.$inferSelect;
