// Storage implementation - references javascript_database and javascript_log_in_with_replit blueprints
import {
  users,
  cards,
  companies,
  ticketCompanies,
  ticketApplications,
  ticketNumbers,
  siteSettings,
  media,
  ticketSettings,
  banners,
  slidingBanners,
  streamingVerifications,
  rewards,
  userRewards,
  pageViews,
  cardClicks,
  socialVerifications,
  events,
  eventParticipations,
  gameSettings,
  gameHistory,
  type User,
  type UpsertUser,
  type Card,
  type InsertCard,
  type Company,
  type InsertCompany,
  type TicketCompany,
  type InsertTicketCompany,
  type TicketApplication,
  type InsertTicketApplication,
  type TicketNumber,
  type InsertTicketNumber,
  type SiteSetting,
  type InsertSiteSetting,
  type Media,
  type InsertMedia,
  type TicketSetting,
  type InsertTicketSetting,
  type Banner,
  type InsertBanner,
  type SlidingBanner,
  type InsertSlidingBanner,
  type StreamingVerification,
  type InsertStreamingVerification,
  type Reward,
  type InsertReward,
  type UserReward,
  type InsertUserReward,
  type PageView,
  type InsertPageView,
  type CardClick,
  type InsertCardClick,
  type SocialVerification,
  type InsertSocialVerification,
  type Event,
  type InsertEvent,
  type EventParticipation,
  type InsertEventParticipation,
  type GameSetting,
  type InsertGameSetting,
  type GameHistory,
  type InsertGameHistory,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, gte, lte, count, sql as drizzleSql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined>;
  createUser(user: Omit<UpsertUser, 'id'>): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  getTopUsersByPoints(limit: number): Promise<User[]>;

  // Card operations
  getAllCards(): Promise<Card[]>;
  getPublishedCards(): Promise<Card[]>;
  getCard(id: number): Promise<Card | undefined>;
  createCard(card: InsertCard): Promise<Card>;
  updateCard(id: number, card: Partial<InsertCard>): Promise<Card>;
  deleteCard(id: number): Promise<void>;
  incrementCardClick(id: number): Promise<void>;

  // Company operations
  getAllCompanies(): Promise<Company[]>;
  getActiveCompanies(): Promise<Company[]>;
  getCompany(id: number): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: number, company: Partial<InsertCompany>): Promise<Company>;
  deleteCompany(id: number): Promise<void>;

  // Ticket Company operations
  getAllTicketCompanies(): Promise<TicketCompany[]>;
  getActiveTicketCompanies(): Promise<TicketCompany[]>;
  getTicketCompany(id: number): Promise<TicketCompany | undefined>;
  createTicketCompany(company: InsertTicketCompany): Promise<TicketCompany>;
  updateTicketCompany(id: number, company: Partial<InsertTicketCompany>): Promise<TicketCompany>;
  deleteTicketCompany(id: number): Promise<void>;

  // Ticket Application operations
  getTicketApplicationsByUser(userId: string): Promise<any[]>;
  getAllTicketApplications(): Promise<any[]>;
  createTicketApplication(application: InsertTicketApplication): Promise<TicketApplication>;
  updateTicketApplicationStatus(id: number, status: string, adminNote?: string): Promise<TicketApplication>;
  deleteTicketApplication(id: number): Promise<void>;

  // Ticket Numbers operations
  getTicketNumbersByApplication(applicationId: number): Promise<any[]>;
  getTicketNumbersByUser(userId: string): Promise<any[]>;
  createTicketNumbers(applicationId: number, count: number): Promise<void>;
  deleteTicketNumbersByApplication(applicationId: number): Promise<void>;

  // Site Settings operations
  getSetting(key: string): Promise<SiteSetting | undefined>;
  setSetting(key: string, value: string): Promise<SiteSetting>;
  getAllSettings(): Promise<SiteSetting[]>;

  // Media operations
  getAllMedia(): Promise<Media[]>;
  createMedia(media: InsertMedia): Promise<Media>;
  deleteMedia(id: number): Promise<void>;

  // Ticket Settings operations
  getTicketSettings(): Promise<TicketSetting | undefined>;
  updateTicketSettings(settings: Partial<InsertTicketSetting>): Promise<TicketSetting>;

  // Banner operations
  getAllBanners(): Promise<Banner[]>;
  getActiveBanners(): Promise<Banner[]>;
  createBanner(banner: InsertBanner): Promise<Banner>;
  updateBanner(id: number, banner: Partial<InsertBanner>): Promise<Banner>;
  deleteBanner(id: number): Promise<void>;

  // Sliding Banner operations
  getAllSlidingBanners(): Promise<SlidingBanner[]>;
  getActiveSlidingBanners(): Promise<SlidingBanner[]>;
  createSlidingBanner(banner: InsertSlidingBanner): Promise<SlidingBanner>;
  updateSlidingBanner(id: number, banner: Partial<InsertSlidingBanner>): Promise<SlidingBanner>;
  deleteSlidingBanner(id: number): Promise<void>;

  // Streaming Verification operations
  getAllStreamingVerifications(): Promise<StreamingVerification[]>;
  getActiveStreamingVerification(): Promise<StreamingVerification | undefined>;
  createStreamingVerification(verification: InsertStreamingVerification): Promise<StreamingVerification>;
  updateStreamingVerification(id: number, verification: Partial<InsertStreamingVerification>): Promise<StreamingVerification>;
  deleteStreamingVerification(id: number): Promise<void>;
  
  // User points operations
  updateUserPoints(userId: string, points: number): Promise<User>;
  getUserPoints(userId: string): Promise<number>;
  updateUserStreamUrl(userId: string, streamUrl: string): Promise<User>;
  updateUserStreamVerification(userId: string, streamUrl: string, verificationDate: Date): Promise<User>;
  
  // Reward operations
  getAllRewards(): Promise<Reward[]>;
  getActiveRewards(): Promise<Reward[]>;
  getReward(id: number): Promise<Reward | undefined>;
  createReward(reward: InsertReward): Promise<Reward>;
  updateReward(id: number, reward: Partial<InsertReward>): Promise<Reward>;
  deleteReward(id: number): Promise<void>;
  
  // User Reward operations (purchases)
  getUserRewards(userId: string): Promise<any[]>;
  getAllUserRewards(): Promise<any[]>;
  purchaseReward(userId: string, rewardId: number): Promise<UserReward>;
  updateUserRewardStatus(id: number, status: string, adminNote?: string): Promise<UserReward>;
  
  // Analytics operations
  trackPageView(pageView: InsertPageView): Promise<PageView>;
  trackCardClick(cardClick: InsertCardClick): Promise<CardClick>;
  getPageViewsCount(startDate?: Date, endDate?: Date): Promise<number>;
  getCardClickStats(startDate?: Date, endDate?: Date): Promise<any[]>;
  getCardClicksCount(cardId: number, startDate?: Date, endDate?: Date): Promise<number>;
  getTotalPageViews(): Promise<number>;
  getTotalCardClicks(): Promise<number>;

  // Social Media Verification operations
  getUserVerifications(userId: string): Promise<SocialVerification[]>;
  getUserVerificationByPlatform(userId: string, platform: string): Promise<SocialVerification | undefined>;
  createVerification(verification: InsertSocialVerification): Promise<SocialVerification>;
  updateVerificationStatus(id: number, status: string, points: number, rejectionReason?: string): Promise<SocialVerification>;
  getPendingVerifications(): Promise<any[]>;
  deleteVerification(id: number): Promise<void>;

  // Event operations
  getAllEvents(): Promise<Event[]>;
  getActiveEvents(): Promise<Event[]>;
  getEvent(id: number): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event>;
  deleteEvent(id: number): Promise<void>;

  // Event Participation operations
  getEventParticipations(eventId: number): Promise<any[]>;
  getUserParticipation(eventId: number, userId: string): Promise<EventParticipation | undefined>;
  createParticipation(participation: InsertEventParticipation): Promise<EventParticipation>;
  deleteParticipation(id: number): Promise<void>;

  // Game Settings operations
  getAllGameSettings(): Promise<GameSetting[]>;
  getGameSetting(gameType: string): Promise<GameSetting | undefined>;
  createGameSetting(settings: InsertGameSetting): Promise<GameSetting>;
  upsertGameSetting(settings: InsertGameSetting): Promise<GameSetting>;
  updateGameSetting(gameType: string, settings: Partial<InsertGameSetting>): Promise<GameSetting>;

  // Game History operations
  createGameHistory(history: InsertGameHistory): Promise<GameHistory>;
  getUserGameHistory(userId: string, limit?: number): Promise<GameHistory[]>;
  getGameHistory(gameType?: string, limit?: number): Promise<GameHistory[]>;
  getUserPoints(userId: string): Promise<number>;
  updateUserPoints(userId: string, points: number): Promise<User>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(
        drizzleSql`${users.email} = ${emailOrUsername} OR ${users.username} = ${emailOrUsername}`
      );
    return user;
  }

  async createUser(userData: Omit<UpsertUser, 'id'>): Promise<User> {
    const [user] = await db.insert(users).values(userData).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getTopUsersByPoints(limit: number): Promise<User[]> {
    const topUsers = await db
      .select()
      .from(users)
      .where(drizzleSql`${users.username} IS NOT NULL`)
      .orderBy(desc(users.points))
      .limit(limit);
    return topUsers;
  }

  // Card operations
  async getAllCards(): Promise<Card[]> {
    return await db.select().from(cards).orderBy(cards.sortOrder);
  }

  async getPublishedCards(): Promise<Card[]> {
    return await db.select().from(cards).where(eq(cards.status, 'published')).orderBy(cards.sortOrder);
  }

  async getCard(id: number): Promise<Card | undefined> {
    const [card] = await db.select().from(cards).where(eq(cards.id, id));
    return card;
  }

  async createCard(card: InsertCard): Promise<Card> {
    const [newCard] = await db.insert(cards).values(card).returning();
    return newCard;
  }

  async updateCard(id: number, cardData: Partial<InsertCard>): Promise<Card> {
    const [updatedCard] = await db
      .update(cards)
      .set({ ...cardData, updatedAt: new Date() })
      .where(eq(cards.id, id))
      .returning();
    return updatedCard;
  }

  async deleteCard(id: number): Promise<void> {
    // Önce ilgili card_clicks kayıtlarını sil
    await db.delete(cardClicks).where(eq(cardClicks.cardId, id));
    // Sonra kartı sil
    await db.delete(cards).where(eq(cards.id, id));
  }

  async incrementCardClick(id: number): Promise<void> {
    const card = await this.getCard(id);
    if (card) {
      await db
        .update(cards)
        .set({ clickCount: card.clickCount + 1 })
        .where(eq(cards.id, id));
    }
  }

  // Company operations
  async getAllCompanies(): Promise<Company[]> {
    return await db.select().from(companies).orderBy(companies.sortOrder);
  }

  async getActiveCompanies(): Promise<Company[]> {
    return await db.select().from(companies).where(eq(companies.status, 'active')).orderBy(companies.sortOrder);
  }

  async getCompany(id: number): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company;
  }

  async createCompany(company: InsertCompany): Promise<Company> {
    const [newCompany] = await db.insert(companies).values(company).returning();
    return newCompany;
  }

  async updateCompany(id: number, companyData: Partial<InsertCompany>): Promise<Company> {
    const [updatedCompany] = await db
      .update(companies)
      .set({ ...companyData, updatedAt: new Date() })
      .where(eq(companies.id, id))
      .returning();
    return updatedCompany;
  }

  async deleteCompany(id: number): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  // Ticket Company operations
  async getAllTicketCompanies(): Promise<TicketCompany[]> {
    return await db.select().from(ticketCompanies).orderBy(ticketCompanies.sortOrder);
  }

  async getActiveTicketCompanies(): Promise<TicketCompany[]> {
    return await db.select().from(ticketCompanies).where(eq(ticketCompanies.status, 'active')).orderBy(ticketCompanies.sortOrder);
  }

  async getTicketCompany(id: number): Promise<TicketCompany | undefined> {
    const [company] = await db.select().from(ticketCompanies).where(eq(ticketCompanies.id, id));
    return company;
  }

  async createTicketCompany(company: InsertTicketCompany): Promise<TicketCompany> {
    const [newCompany] = await db.insert(ticketCompanies).values(company).returning();
    return newCompany;
  }

  async updateTicketCompany(id: number, companyData: Partial<InsertTicketCompany>): Promise<TicketCompany> {
    const [updatedCompany] = await db
      .update(ticketCompanies)
      .set({ ...companyData, updatedAt: new Date() })
      .where(eq(ticketCompanies.id, id))
      .returning();
    return updatedCompany;
  }

  async deleteTicketCompany(id: number): Promise<void> {
    await db.delete(ticketCompanies).where(eq(ticketCompanies.id, id));
  }

  // Ticket Application operations
  async getTicketApplicationsByUser(userId: string): Promise<any[]> {
    const results = await db.query.ticketApplications.findMany({
      where: eq(ticketApplications.userId, userId),
      with: {
        ticketCompany: true,
      },
      orderBy: [desc(ticketApplications.createdAt)],
    });
    return results;
  }

  async getAllTicketApplications(): Promise<any[]> {
    const results = await db.query.ticketApplications.findMany({
      with: {
        user: true,
        ticketCompany: true,
      },
      orderBy: [desc(ticketApplications.createdAt)],
    });
    return results;
  }

  async createTicketApplication(application: InsertTicketApplication): Promise<TicketApplication> {
    const [newApplication] = await db.insert(ticketApplications).values(application).returning();
    return newApplication;
  }

  async updateTicketApplicationStatus(id: number, status: string, adminNote?: string): Promise<TicketApplication> {
    const [updatedApplication] = await db
      .update(ticketApplications)
      .set({ status, adminNote, updatedAt: new Date() })
      .where(eq(ticketApplications.id, id))
      .returning();
    return updatedApplication;
  }

  async deleteTicketApplication(id: number): Promise<void> {
    await db.delete(ticketApplications).where(eq(ticketApplications.id, id));
  }

  // Ticket Numbers operations
  async getTicketNumbersByApplication(applicationId: number): Promise<any[]> {
    const results = await db.query.ticketNumbers.findMany({
      where: eq(ticketNumbers.ticketApplicationId, applicationId),
      orderBy: [desc(ticketNumbers.createdAt)],
    });
    return results;
  }

  async getTicketNumbersByUser(userId: string): Promise<any[]> {
    const results = await db.query.ticketNumbers.findMany({
      with: {
        ticketApplication: {
          with: {
            ticketCompany: true,
          },
        },
      },
    });
    // Filter by userId
    return results.filter((tn: any) => tn.ticketApplication?.userId === userId);
  }

  async createTicketNumbers(applicationId: number, count: number): Promise<void> {
    // 8 haneli benzersiz numaralar üret
    const numbers: InsertTicketNumber[] = [];
    
    for (let i = 0; i < count; i++) {
      let ticketNumber = '';
      let isUnique = false;
      
      while (!isUnique) {
        // 8 haneli random numara üret
        ticketNumber = Math.floor(10000000 + Math.random() * 90000000).toString();
        
        // Benzersiz mi kontrol et
        const existing = await db.query.ticketNumbers.findFirst({
          where: eq(ticketNumbers.ticketNumber, ticketNumber),
        });
        
        if (!existing) {
          isUnique = true;
        }
      }
      
      numbers.push({
        ticketApplicationId: applicationId,
        ticketNumber,
      });
    }
    
    // Tüm numaraları ekle
    if (numbers.length > 0) {
      await db.insert(ticketNumbers).values(numbers);
    }
  }

  async deleteTicketNumbersByApplication(applicationId: number): Promise<void> {
    await db.delete(ticketNumbers).where(eq(ticketNumbers.ticketApplicationId, applicationId));
  }

  // Site Settings operations
  async getSetting(key: string): Promise<SiteSetting | undefined> {
    const [setting] = await db.select().from(siteSettings).where(eq(siteSettings.key, key));
    return setting;
  }

  async setSetting(key: string, value: string): Promise<SiteSetting> {
    const existing = await this.getSetting(key);
    if (existing) {
      const [updated] = await db
        .update(siteSettings)
        .set({ value, updatedAt: new Date() })
        .where(eq(siteSettings.key, key))
        .returning();
      return updated;
    } else {
      const [newSetting] = await db.insert(siteSettings).values({ key, value }).returning();
      return newSetting;
    }
  }

  async getAllSettings(): Promise<SiteSetting[]> {
    return await db.select().from(siteSettings);
  }

  // Media operations
  async getAllMedia(): Promise<Media[]> {
    return await db.select().from(media).orderBy(desc(media.createdAt));
  }

  async createMedia(mediaData: InsertMedia): Promise<Media> {
    const [newMedia] = await db.insert(media).values(mediaData).returning();
    return newMedia;
  }

  async deleteMedia(id: number): Promise<void> {
    await db.delete(media).where(eq(media.id, id));
  }

  // Ticket Settings operations
  async getTicketSettings(): Promise<TicketSetting | undefined> {
    const [settings] = await db.select().from(ticketSettings).limit(1);
    if (!settings) {
      // Create default settings if none exist
      const [newSettings] = await db
        .insert(ticketSettings)
        .values({
          ticketPrice: 500,
          minimumInvestment: 100,
          infoMessage: '1 Bilet = 500₺',
        })
        .returning();
      return newSettings;
    }
    return settings;
  }

  async updateTicketSettings(settingsData: Partial<InsertTicketSetting>): Promise<TicketSetting> {
    const existing = await this.getTicketSettings();
    if (existing) {
      const [updated] = await db
        .update(ticketSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(ticketSettings.id, existing.id))
        .returning();
      return updated;
    }
    const [newSettings] = await db.insert(ticketSettings).values(settingsData as InsertTicketSetting).returning();
    return newSettings;
  }

  // Banner operations
  async getAllBanners(): Promise<Banner[]> {
    return await db.select().from(banners).orderBy(banners.sortOrder);
  }

  async getActiveBanners(): Promise<Banner[]> {
    return await db.select().from(banners).where(eq(banners.status, 'active')).orderBy(banners.sortOrder);
  }

  async createBanner(banner: InsertBanner): Promise<Banner> {
    const [newBanner] = await db.insert(banners).values(banner).returning();
    return newBanner;
  }

  async updateBanner(id: number, bannerData: Partial<InsertBanner>): Promise<Banner> {
    const [updatedBanner] = await db
      .update(banners)
      .set({ ...bannerData, updatedAt: new Date() })
      .where(eq(banners.id, id))
      .returning();
    return updatedBanner;
  }

  async deleteBanner(id: number): Promise<void> {
    await db.delete(banners).where(eq(banners.id, id));
  }

  // Sliding Banner operations
  async getAllSlidingBanners(): Promise<SlidingBanner[]> {
    return await db.select().from(slidingBanners).orderBy(slidingBanners.sortOrder);
  }

  async getActiveSlidingBanners(): Promise<SlidingBanner[]> {
    return await db.select().from(slidingBanners).where(eq(slidingBanners.status, 'active')).orderBy(slidingBanners.sortOrder);
  }

  async createSlidingBanner(banner: InsertSlidingBanner): Promise<SlidingBanner> {
    const [newBanner] = await db.insert(slidingBanners).values(banner).returning();
    return newBanner;
  }

  async updateSlidingBanner(id: number, bannerData: Partial<InsertSlidingBanner>): Promise<SlidingBanner> {
    const [updatedBanner] = await db
      .update(slidingBanners)
      .set({ ...bannerData, updatedAt: new Date() })
      .where(eq(slidingBanners.id, id))
      .returning();
    return updatedBanner;
  }

  async deleteSlidingBanner(id: number): Promise<void> {
    await db.delete(slidingBanners).where(eq(slidingBanners.id, id));
  }

  // Streaming Verification operations
  async getAllStreamingVerifications(): Promise<StreamingVerification[]> {
    return await db.select().from(streamingVerifications).orderBy(desc(streamingVerifications.createdAt));
  }

  async getActiveStreamingVerification(): Promise<StreamingVerification | undefined> {
    const [verification] = await db
      .select()
      .from(streamingVerifications)
      .where(eq(streamingVerifications.isActive, true))
      .limit(1);
    return verification;
  }

  async createStreamingVerification(verificationData: InsertStreamingVerification): Promise<StreamingVerification> {
    const [verification] = await db.insert(streamingVerifications).values(verificationData).returning();
    return verification;
  }

  async updateStreamingVerification(id: number, verificationData: Partial<InsertStreamingVerification>): Promise<StreamingVerification> {
    const [updated] = await db
      .update(streamingVerifications)
      .set({ ...verificationData, updatedAt: new Date() })
      .where(eq(streamingVerifications.id, id))
      .returning();
    return updated;
  }

  async deleteStreamingVerification(id: number): Promise<void> {
    await db.delete(streamingVerifications).where(eq(streamingVerifications.id, id));
  }

  // User points operations
  async updateUserPoints(userId: string, points: number): Promise<User> {
    const [updated] = await db
      .update(users)
      .set({ points, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async getUserPoints(userId: string): Promise<number> {
    const user = await this.getUser(userId);
    return user?.points || 0;
  }

  async updateUserStreamUrl(userId: string, streamUrl: string): Promise<User> {
    const [updated] = await db
      .update(users)
      .set({ streamUrl, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async updateUserStreamVerification(userId: string, streamUrl: string, verificationDate: Date): Promise<User> {
    const [updated] = await db
      .update(users)
      .set({ 
        lastVerifiedStreamUrl: streamUrl,
        lastStreamVerificationDate: verificationDate,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  // Reward operations
  async getAllRewards(): Promise<Reward[]> {
    return await db.select().from(rewards).orderBy(rewards.sortOrder);
  }

  async getActiveRewards(): Promise<Reward[]> {
    return await db.select().from(rewards).where(eq(rewards.isActive, true)).orderBy(rewards.sortOrder);
  }

  async getReward(id: number): Promise<Reward | undefined> {
    const [reward] = await db.select().from(rewards).where(eq(rewards.id, id));
    return reward;
  }

  async createReward(rewardData: InsertReward): Promise<Reward> {
    const [reward] = await db.insert(rewards).values(rewardData).returning();
    return reward;
  }

  async updateReward(id: number, rewardData: Partial<InsertReward>): Promise<Reward> {
    const [updated] = await db
      .update(rewards)
      .set({ ...rewardData, updatedAt: new Date() })
      .where(eq(rewards.id, id))
      .returning();
    return updated;
  }

  async deleteReward(id: number): Promise<void> {
    await db.delete(rewards).where(eq(rewards.id, id));
  }

  // User Reward operations
  async getUserRewards(userId: string): Promise<any[]> {
    return await db
      .select({
        id: userRewards.id,
        rewardId: userRewards.rewardId,
        pointsSpent: userRewards.pointsSpent,
        status: userRewards.status,
        adminNote: userRewards.adminNote,
        purchasedAt: userRewards.purchasedAt,
        rewardTitle: rewards.title,
        rewardDescription: rewards.description,
        rewardImage: rewards.imageUrl,
      })
      .from(userRewards)
      .leftJoin(rewards, eq(userRewards.rewardId, rewards.id))
      .where(eq(userRewards.userId, userId))
      .orderBy(desc(userRewards.purchasedAt));
  }

  async getAllUserRewards(): Promise<any[]> {
    return await db
      .select({
        id: userRewards.id,
        userId: userRewards.userId,
        rewardId: userRewards.rewardId,
        pointsSpent: userRewards.pointsSpent,
        status: userRewards.status,
        adminNote: userRewards.adminNote,
        purchasedAt: userRewards.purchasedAt,
        rewardTitle: rewards.title,
        rewardDescription: rewards.description,
        userEmail: users.email,
        userFirstName: users.firstName,
        userLastName: users.lastName,
      })
      .from(userRewards)
      .leftJoin(rewards, eq(userRewards.rewardId, rewards.id))
      .leftJoin(users, eq(userRewards.userId, users.id))
      .orderBy(desc(userRewards.purchasedAt));
  }

  async purchaseReward(userId: string, rewardId: number): Promise<UserReward> {
    // Get reward details
    const reward = await this.getReward(rewardId);
    if (!reward) {
      throw new Error("Ödül bulunamadı");
    }

    // Get user current points
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // Check if user has enough points
    if (user.points < reward.pointsCost) {
      throw new Error("Yetersiz puan");
    }

    // Deduct points from user
    const newPoints = user.points - reward.pointsCost;
    await this.updateUserPoints(userId, newPoints);

    // Create user reward record
    const [purchase] = await db
      .insert(userRewards)
      .values({
        userId,
        rewardId,
        pointsSpent: reward.pointsCost,
        status: 'claimed',
      })
      .returning();

    return purchase;
  }

  async updateUserRewardStatus(id: number, status: string, adminNote?: string): Promise<UserReward> {
    const [updated] = await db
      .update(userRewards)
      .set({ status, adminNote })
      .where(eq(userRewards.id, id))
      .returning();
    return updated;
  }

  async trackPageView(pageView: InsertPageView): Promise<PageView> {
    const [view] = await db.insert(pageViews).values(pageView).returning();
    return view;
  }

  async trackCardClick(cardClick: InsertCardClick): Promise<CardClick> {
    const [click] = await db.insert(cardClicks).values(cardClick).returning();
    return click;
  }

  async getPageViewsCount(startDate?: Date, endDate?: Date): Promise<number> {
    let query = db.select({ count: count() }).from(pageViews);
    
    if (startDate && endDate) {
      query = query.where(
        drizzleSql`${pageViews.createdAt} >= ${startDate} AND ${pageViews.createdAt} <= ${endDate}`
      ) as any;
    } else if (startDate) {
      query = query.where(gte(pageViews.createdAt, startDate)) as any;
    } else if (endDate) {
      query = query.where(lte(pageViews.createdAt, endDate)) as any;
    }
    
    const result = await query;
    return result[0]?.count || 0;
  }

  async getCardClickStats(startDate?: Date, endDate?: Date): Promise<any[]> {
    let query = db
      .select({
        cardId: cardClicks.cardId,
        cardTitle: cards.title,
        cardSubtitle: cards.subtitle,
        clicks: count(),
      })
      .from(cardClicks)
      .leftJoin(cards, eq(cardClicks.cardId, cards.id))
      .groupBy(cardClicks.cardId, cards.title, cards.subtitle)
      .orderBy(desc(count()));
    
    if (startDate && endDate) {
      query = query.where(
        drizzleSql`${cardClicks.createdAt} >= ${startDate} AND ${cardClicks.createdAt} <= ${endDate}`
      ) as any;
    } else if (startDate) {
      query = query.where(gte(cardClicks.createdAt, startDate)) as any;
    } else if (endDate) {
      query = query.where(lte(cardClicks.createdAt, endDate)) as any;
    }
    
    return await query;
  }

  async getCardClicksCount(cardId: number, startDate?: Date, endDate?: Date): Promise<number> {
    let whereCondition;
    
    if (startDate && endDate) {
      whereCondition = drizzleSql`${cardClicks.cardId} = ${cardId} AND ${cardClicks.createdAt} >= ${startDate} AND ${cardClicks.createdAt} <= ${endDate}`;
    } else if (startDate) {
      whereCondition = drizzleSql`${cardClicks.cardId} = ${cardId} AND ${cardClicks.createdAt} >= ${startDate}`;
    } else if (endDate) {
      whereCondition = drizzleSql`${cardClicks.cardId} = ${cardId} AND ${cardClicks.createdAt} <= ${endDate}`;
    } else {
      whereCondition = eq(cardClicks.cardId, cardId);
    }
    
    const result = await db
      .select({ count: count() })
      .from(cardClicks)
      .where(whereCondition);
    
    return result[0]?.count || 0;
  }

  async getTotalPageViews(): Promise<number> {
    const result = await db.select({ count: count() }).from(pageViews);
    return result[0]?.count || 0;
  }

  async getTotalCardClicks(): Promise<number> {
    const result = await db.select({ count: count() }).from(cardClicks);
    return result[0]?.count || 0;
  }

  // Social Media Verification operations
  async getUserVerifications(userId: string): Promise<SocialVerification[]> {
    return await db
      .select()
      .from(socialVerifications)
      .where(eq(socialVerifications.userId, userId))
      .orderBy(desc(socialVerifications.createdAt));
  }

  async getUserVerificationByPlatform(userId: string, platform: string): Promise<SocialVerification | undefined> {
    const [verification] = await db
      .select()
      .from(socialVerifications)
      .where(
        drizzleSql`${socialVerifications.userId} = ${userId} AND ${socialVerifications.platform} = ${platform}`
      );
    return verification;
  }

  async createVerification(verification: InsertSocialVerification): Promise<SocialVerification> {
    const [created] = await db
      .insert(socialVerifications)
      .values(verification)
      .returning();
    return created;
  }

  async updateVerificationStatus(
    id: number,
    status: string,
    points: number,
    rejectionReason?: string
  ): Promise<SocialVerification> {
    const updateData: any = {
      status,
      points,
      updatedAt: new Date(),
    };

    if (status === 'approved') {
      updateData.verifiedAt = new Date();
    }

    if (rejectionReason) {
      updateData.rejectionReason = rejectionReason;
    }

    const [updated] = await db
      .update(socialVerifications)
      .set(updateData)
      .where(eq(socialVerifications.id, id))
      .returning();

    return updated;
  }

  async getPendingVerifications(): Promise<any[]> {
    const verifications = await db
      .select({
        id: socialVerifications.id,
        userId: socialVerifications.userId,
        platform: socialVerifications.platform,
        platformUsername: socialVerifications.platformUsername,
        status: socialVerifications.status,
        points: socialVerifications.points,
        createdAt: socialVerifications.createdAt,
        userEmail: users.email,
        userFirstName: users.firstName,
        userLastName: users.lastName,
      })
      .from(socialVerifications)
      .leftJoin(users, eq(socialVerifications.userId, users.id))
      .where(eq(socialVerifications.status, 'pending'))
      .orderBy(desc(socialVerifications.createdAt));

    return verifications;
  }

  async deleteVerification(id: number): Promise<void> {
    await db.delete(socialVerifications).where(eq(socialVerifications.id, id));
  }

  // Event operations
  async getAllEvents(): Promise<Event[]> {
    return await db.select().from(events).orderBy(desc(events.createdAt));
  }

  async getActiveEvents(): Promise<Event[]> {
    const now = new Date();
    return await db
      .select()
      .from(events)
      .where(
        drizzleSql`${events.isActive} = true AND (${events.endDate} IS NULL OR ${events.endDate} >= ${now})`
      )
      .orderBy(desc(events.createdAt));
  }

  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event;
  }

  async createEvent(eventData: InsertEvent): Promise<Event> {
    const [event] = await db.insert(events).values(eventData).returning();
    return event;
  }

  async updateEvent(id: number, eventData: Partial<InsertEvent>): Promise<Event> {
    const [updated] = await db
      .update(events)
      .set({ ...eventData, updatedAt: new Date() })
      .where(eq(events.id, id))
      .returning();
    return updated;
  }

  async deleteEvent(id: number): Promise<void> {
    await db.delete(events).where(eq(events.id, id));
  }

  // Event Participation operations
  async getEventParticipations(eventId: number): Promise<any[]> {
    const participations = await db
      .select({
        id: eventParticipations.id,
        eventId: eventParticipations.eventId,
        userId: eventParticipations.userId,
        message: eventParticipations.message,
        createdAt: eventParticipations.createdAt,
        username: users.username,
        userEmail: users.email,
        telegramUsername: socialVerifications.platformUsername,
      })
      .from(eventParticipations)
      .leftJoin(users, eq(eventParticipations.userId, users.id))
      .leftJoin(
        socialVerifications,
        drizzleSql`${socialVerifications.userId} = ${eventParticipations.userId} AND ${socialVerifications.platform} = 'telegram' AND ${socialVerifications.status} = 'approved'`
      )
      .where(eq(eventParticipations.eventId, eventId))
      .orderBy(desc(eventParticipations.createdAt));

    return participations;
  }

  async getUserParticipation(eventId: number, userId: string): Promise<EventParticipation | undefined> {
    const [participation] = await db
      .select()
      .from(eventParticipations)
      .where(
        drizzleSql`${eventParticipations.eventId} = ${eventId} AND ${eventParticipations.userId} = ${userId}`
      );
    return participation;
  }

  async createParticipation(participationData: InsertEventParticipation): Promise<EventParticipation> {
    const [participation] = await db
      .insert(eventParticipations)
      .values(participationData)
      .returning();
    return participation;
  }

  async deleteParticipation(id: number): Promise<void> {
    await db.delete(eventParticipations).where(eq(eventParticipations.id, id));
  }

  // Game Settings operations
  async getAllGameSettings(): Promise<GameSetting[]> {
    return await db.select().from(gameSettings).orderBy(gameSettings.id);
  }

  async getGameSetting(gameType: string): Promise<GameSetting | undefined> {
    const [setting] = await db
      .select()
      .from(gameSettings)
      .where(eq(gameSettings.gameType, gameType));
    return setting;
  }

  async createGameSetting(settingsData: InsertGameSetting): Promise<GameSetting> {
    const [created] = await db
      .insert(gameSettings)
      .values(settingsData)
      .returning();
    return created;
  }

  async upsertGameSetting(settingsData: InsertGameSetting): Promise<GameSetting> {
    const existing = await this.getGameSetting(settingsData.gameType);
    if (existing) {
      return await this.updateGameSetting(settingsData.gameType, settingsData);
    }
    return await this.createGameSetting(settingsData);
  }

  async updateGameSetting(gameType: string, settingsData: Partial<InsertGameSetting>): Promise<GameSetting> {
    const [updated] = await db
      .update(gameSettings)
      .set({ ...settingsData, updatedAt: new Date() })
      .where(eq(gameSettings.gameType, gameType))
      .returning();
    return updated;
  }

  // Game History operations
  async createGameHistory(historyData: InsertGameHistory): Promise<GameHistory> {
    const [history] = await db
      .insert(gameHistory)
      .values(historyData)
      .returning();
    return history;
  }

  async getUserGameHistory(userId: string, limit: number = 50): Promise<GameHistory[]> {
    return await db
      .select()
      .from(gameHistory)
      .where(eq(gameHistory.userId, userId))
      .orderBy(desc(gameHistory.createdAt))
      .limit(limit);
  }

  async getGameHistory(gameType?: string, limit: number = 100): Promise<GameHistory[]> {
    if (gameType) {
      return await db
        .select()
        .from(gameHistory)
        .where(eq(gameHistory.gameType, gameType))
        .orderBy(desc(gameHistory.createdAt))
        .limit(limit);
    }
    return await db
      .select()
      .from(gameHistory)
      .orderBy(desc(gameHistory.createdAt))
      .limit(limit);
  }
}

export const storage = new DatabaseStorage();
