import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/public/Header";
import BannerSlider from "@/components/public/BannerSlider";
import PromotionalCard from "@/components/public/PromotionalCard";
import WelcomeDialog from "@/components/public/WelcomeDialog";
import CompaniesMarquee from "@/components/public/CompaniesMarquee";
import TextMarquee from "@/components/public/TextMarquee";
import TopMarqueeBanners from "@/components/public/TopMarqueeBanners";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import type { Card, SiteSetting } from "@shared/schema";

export default function Home() {
  useEffect(() => {
    // Ana sayfa için desktop viewport
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute('content', 'width=1280');
    }

    const trackPageView = async () => {
      try {
        await apiRequest('POST', '/api/analytics/page-view', {
          path: window.location.pathname,
          referrer: document.referrer,
        });
      } catch (error) {
        console.error("Failed to track page view:", error);
      }
    };

    trackPageView();
  }, []);
  const { data: cards, isLoading: cardsLoading } = useQuery<Card[]>({
    queryKey: ['/api/cards'],
  });

  const { data: siteSettings } = useQuery<SiteSetting[]>({
    queryKey: ['/api/site-settings'],
  });

  // Get grid settings with defaults
  const gridDesktop = siteSettings?.find(s => s.key === 'gridColumnsDesktop')?.value || "3";
  const gridTablet = siteSettings?.find(s => s.key === 'gridColumnsTablet')?.value || "2";
  const gridMobile = siteSettings?.find(s => s.key === 'gridColumnsMobile')?.value || "1";

  // Generate grid classes based on settings
  const gridClass = `grid gap-6 grid-cols-${gridMobile} md:grid-cols-${gridTablet} lg:grid-cols-${gridDesktop}`;

  // Filter cards based on status and visibility
  const visibleCards = cards?.filter(card => {
    if (card.status !== 'published') return false;

    // Check time-based visibility
    const now = new Date();
    if (card.visibleFrom && new Date(card.visibleFrom) > now) return false;
    if (card.visibleTo && new Date(card.visibleTo) < now) return false;

    return true;
  }).sort((a, b) => a.sortOrder - b.sortOrder) || [];


  return (
    <div className="min-h-screen bg-background">
      <WelcomeDialog />
      <TextMarquee />
      <TopMarqueeBanners />
      <CompaniesMarquee />
      <Header />

      <main className="container mx-auto px-4 py-8">
        {/* Banner Slider */}
        <div className="mb-12">
          <BannerSlider />
        </div>

        {/* Page Title */}
        <div className="mb-8 text-center">
          <h1 className="text-5xl font-bold mb-3 bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent animate-in fade-in slide-in-from-bottom-3 duration-700">
            Güvenilir Siteler
          </h1>
          <p className="text-lg text-muted-foreground animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150">
            ✨ En iyi ve güvenilir platformları keşfedin
          </p>
        </div>

        {/* Cards Grid */}
        {cardsLoading ? (
          <div className={gridClass}>
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        ) : visibleCards.length > 0 ? (
          <div className={gridClass} data-testid="cards-grid">
            {visibleCards.map((card) => (
              <PromotionalCard key={card.id} card={card} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-muted-foreground text-lg">Henüz kart bulunmamaktadır.</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center">
            <p className="text-sm text-muted-foreground text-center">
              © {new Date().getFullYear()} Güvenilir Siteler. Tüm hakları saklıdır.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
