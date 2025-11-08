import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SlidingBanner } from "@shared/schema";

export default function TopMarqueeBanners() {
  const { data: banners } = useQuery<SlidingBanner[]>({
    queryKey: ['/api/sliding-banners'],
  });

  const scrollRef1 = useRef<HTMLDivElement>(null);
  const scrollRef2 = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();
  const position1Ref = useRef(0);
  const position2Ref = useRef(0);
  const [imagesLoaded, setImagesLoaded] = useState(false);

  const activeBanners = banners?.filter(b => b.status === 'active').sort((a, b) => a.sortOrder - b.sortOrder) || [];

  // Resimlerin yüklendiğinden emin ol
  useEffect(() => {
    if (!activeBanners.length) {
      setImagesLoaded(false);
      return;
    }

    setImagesLoaded(false);

    // Tüm logo resimlerinin yüklenmesini bekle
    const imagePromises = activeBanners.map((banner) => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve(); // Hata olsa bile devam et
        img.src = banner.imageUrl;
      });
    });

    Promise.all(imagePromises).then(() => {
      setImagesLoaded(true);
    });
  }, [activeBanners]);

  useEffect(() => {
    if (!imagesLoaded || !activeBanners.length || !scrollRef1.current || !scrollRef2.current) return;

    const scrollSpeed = 1; // Piksel/frame
    let initialized = false;

    const initializeAnimation = () => {
      if (!scrollRef1.current || !scrollRef2.current || initialized) return;

      const contentWidth = scrollRef1.current.scrollWidth;

      // Sıfır width kontrolü - DOM henüz hazır değilse bekle
      if (contentWidth === 0) {
        return;
      }

      initialized = true;

      // İlk track sıfırdan başlasın, ikinci track sağda olsun
      position1Ref.current = 0;
      position2Ref.current = contentWidth;
      
      // Initial pozisyonları set et
      scrollRef1.current.style.transform = `translateX(0px)`;
      scrollRef2.current.style.transform = `translateX(${contentWidth}px)`;

      const animate = () => {
        // Her iki DIV'i sola kaydır
        position1Ref.current -= scrollSpeed;
        position2Ref.current -= scrollSpeed;

        // DIV tamamen solda çıktıysa, sağa taşı (görünmeden)
        if (position1Ref.current <= -contentWidth) {
          position1Ref.current = position2Ref.current + contentWidth;
        }
        if (position2Ref.current <= -contentWidth) {
          position2Ref.current = position1Ref.current + contentWidth;
        }

        // Pozisyonları uygula
        if (scrollRef1.current && scrollRef2.current) {
          scrollRef1.current.style.transform = `translateX(${position1Ref.current}px)`;
          scrollRef2.current.style.transform = `translateX(${position2Ref.current}px)`;
        }

        animationFrameRef.current = requestAnimationFrame(animate);
      };

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    // ResizeObserver ile container width değişikliklerini dinle
    const resizeObserver = new ResizeObserver(() => {
      if (!initialized) {
        initializeAnimation();
      }
    });

    if (scrollRef1.current) {
      resizeObserver.observe(scrollRef1.current);
    }

    // İlk deneme
    const initTimer = setTimeout(initializeAnimation, 100);

    return () => {
      clearTimeout(initTimer);
      resizeObserver.disconnect();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [imagesLoaded, activeBanners.length]);

  if (!activeBanners.length) {
    return null;
  }

  const getImageHeight = (size: string | null | undefined) => {
    switch (size) {
      case 'small':
        return 50; // 200x100 -> yükseklik 50px (banner için uygun)
      case 'large':
        return 100; // 800x400 -> yükseklik 100px
      case 'medium':
      default:
        return 75; // 400x200 -> yükseklik 75px
    }
  };

  const renderBanners = () => activeBanners.map((banner) => {
    const height = getImageHeight(banner.imageSize);
    return (
      <a
        key={banner.id}
        href={banner.link || '#'}
        target={banner.linkTarget}
        rel="noopener noreferrer"
        className="flex-shrink-0 inline-flex items-center hover-elevate active-elevate-2 rounded-3xl overflow-hidden bg-card border-2 border-primary/30 shadow-lg transition-all hover:shadow-primary/50 hover:border-primary/60 mx-3"
        data-testid={`top-banner-${banner.id}`}
      >
        <img
          src={banner.imageUrl}
          alt="Kayan Banner"
          className="w-auto object-contain"
          style={{ height: `${height}px`, maxWidth: '400px' }}
        />
        {banner.buttonText && (
          <div className="px-6 py-3 bg-gradient-to-r from-primary/90 to-primary text-primary-foreground font-bold text-sm uppercase tracking-wide whitespace-nowrap">
            {banner.buttonText}
          </div>
        )}
      </a>
    );
  });

  return (
    <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border-b border-border overflow-hidden">
      <div className="relative h-24 flex items-center">
        {/* İlk DIV - JavaScript ile kayacak */}
        <div ref={scrollRef1} className="absolute flex gap-8 whitespace-nowrap">
          {renderBanners()}
        </div>
        {/* İkinci DIV - JavaScript ile kayacak (kesintisiz döngü için) */}
        <div ref={scrollRef2} className="absolute flex gap-8 whitespace-nowrap">
          {renderBanners()}
        </div>
      </div>
    </div>
  );
}
