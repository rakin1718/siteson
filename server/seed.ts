// Seed script to populate database with sample data
import { storage } from "./storage";

async function seed() {
  console.log("🌱 Starting database seed...");

  try {
    // Create sample companies
    console.log("Creating companies...");
    const company1 = await storage.createCompany({
      name: "Betist",
      logoUrl: "https://logo.clearbit.com/betist.com",
      websiteUrl: "https://betist.com",
      status: "active",
      sortOrder: 1,
    });

    const company2 = await storage.createCompany({
      name: "Bets10",
      logoUrl: "https://logo.clearbit.com/bets10.com",
      websiteUrl: "https://bets10.com",
      status: "active",
      sortOrder: 2,
    });

    const company3 = await storage.createCompany({
      name: "Superbahis",
      logoUrl: "https://logo.clearbit.com/superbahis.com",
      websiteUrl: "https://superbahis.com",
      status: "active",
      sortOrder: 3,
    });

    console.log(`✅ Created ${3} companies`);

    // Create sample cards
    console.log("Creating promotional cards...");
    const card1 = await storage.createCard({
      title: "HOŞGELDIN BONUSU",
      subtitle: "%100 Bonus + 100 Freespin",
      logoUrl: "https://logo.clearbit.com/betist.com",
      link: "https://betist.com",
      linkTarget: "_blank",
      backgroundColor: "#8b5cf6",
      status: "published",
      sortOrder: 1,
    });

    const card2 = await storage.createCard({
      title: "KAYIP BONUSU",
      subtitle: "%20 Kayıp İadesi",
      logoUrl: "https://logo.clearbit.com/bets10.com",
      link: "https://bets10.com",
      linkTarget: "_blank",
      backgroundColor: "#f59e0b",
      status: "published",
      sortOrder: 2,
    });

    const card3 = await storage.createCard({
      title: "YATIRIM BONUSU",
      subtitle: "1000₺'ye Kadar Bonus",
      logoUrl: "https://logo.clearbit.com/superbahis.com",
      link: "https://superbahis.com",
      linkTarget: "_blank",
      backgroundColor: "#10b981",
      status: "published",
      sortOrder: 3,
    });

    const card4 = await storage.createCard({
      title: "GÜNLÜK BONUS",
      subtitle: "Her Gün %10 Ekstra",
      logoUrl: "https://logo.clearbit.com/betist.com",
      link: "https://betist.com",
      linkTarget: "_blank",
      backgroundColor: "#ef4444",
      status: "published",
      sortOrder: 4,
    });

    const card5 = await storage.createCard({
      title: "SPOR BONUSU",
      subtitle: "500₺ Deneme Bonusu",
      logoUrl: "https://logo.clearbit.com/bets10.com",
      link: "https://bets10.com",
      linkTarget: "_blank",
      backgroundColor: "#3b82f6",
      status: "published",
      sortOrder: 5,
    });

    const card6 = await storage.createCard({
      title: "CASINO BONUSU",
      subtitle: "%150 + 250 Freespin",
      logoUrl: "https://logo.clearbit.com/superbahis.com",
      link: "https://superbahis.com",
      linkTarget: "_blank",
      backgroundColor: "#ec4899",
      status: "published",
      sortOrder: 6,
    });

    console.log(`✅ Created ${6} cards`);

    // Create sample banners
    console.log("Creating banners...");
    const banner1 = await storage.createBanner({
      title: "Hoş Geldin Bonusu",
      subtitle: "İlk üyeliğinize özel %100 bonus kazanın!",
      imageUrl: "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&h=400&fit=crop",
      link: "https://example.com",
      linkTarget: "_blank",
      status: "active",
      sortOrder: 1,
    });

    const banner2 = await storage.createBanner({
      title: "Kayıp Bonusu",
      subtitle: "Kayıplarınızın %20'sini geri alın",
      imageUrl: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=1200&h=400&fit=crop",
      link: "https://example.com",
      linkTarget: "_blank",
      status: "active",
      sortOrder: 2,
    });

    console.log(`✅ Created ${2} banners`);

    // Initialize ticket settings
    console.log("Initializing ticket settings...");
    await storage.getTicketSettings(); // This will create default settings if none exist
    console.log("✅ Ticket settings initialized");

    // Initialize game settings
    console.log("Initializing game settings...");
    
    await storage.upsertGameSetting({
      gameType: "dice",
      gameName: "Zar Oyunu",
      rtpPercentage: 95,
      minBet: 10,
      maxBet: 1000,
      isActive: true,
      houseEdge: 5,
    });

    await storage.upsertGameSetting({
      gameType: "blackjack",
      gameName: "Blackjack",
      rtpPercentage: 97,
      minBet: 10,
      maxBet: 2000,
      isActive: true,
      houseEdge: 3,
    });

    await storage.upsertGameSetting({
      gameType: "aviator",
      gameName: "Aviator",
      rtpPercentage: 96,
      minBet: 10,
      maxBet: 5000,
      isActive: true,
      houseEdge: 4,
    });

    await storage.upsertGameSetting({
      gameType: "mines",
      gameName: "Mayın Tarlası",
      rtpPercentage: 95,
      minBet: 10,
      maxBet: 1000,
      isActive: true,
      houseEdge: 5,
    });

    await storage.upsertGameSetting({
      gameType: "wheel",
      gameName: "Çarkıfelek",
      rtpPercentage: 94,
      minBet: 10,
      maxBet: 2000,
      isActive: true,
      houseEdge: 6,
    });

    console.log("✅ Game settings initialized");

    console.log("\n✅ Database seeded successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    process.exit(1);
  }
}

seed();
