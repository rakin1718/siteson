import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Company } from "@shared/schema";

export default function CompaniesMarquee() {
  const { data: companies } = useQuery<Company[]>({
    queryKey: ['/api/companies'],
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef1 = useRef<HTMLDivElement>(null);
  const scrollRef2 = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();
  const position1Ref = useRef(0);
  const position2Ref = useRef(0);
  const [imagesLoaded, setImagesLoaded] = useState(false);

  const activeCompanies = companies?.filter(c => c.status === 'active').sort((a, b) => a.sortOrder - b.sortOrder) || [];

  useEffect(() => {
    if (!activeCompanies.length) return;

    // Tüm logo resimlerinin yüklenmesini bekle
    const imagePromises = activeCompanies.map((company) => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve(); // Hata olsa bile devam et
        img.src = company.logoUrl;
      });
    });

    Promise.all(imagePromises).then(() => {
      setImagesLoaded(true);
    });
  }, [activeCompanies.length]);

  useEffect(() => {
    if (!imagesLoaded || !activeCompanies.length || !scrollRef1.current || !scrollRef2.current) return;

    // Kısa gecikme ile DOM'un tam render olmasını bekle
    const initTimer = setTimeout(() => {
      if (!scrollRef1.current || !scrollRef2.current) return;

      const scrollSpeed = 0.5;
      const contentWidth = scrollRef1.current.scrollWidth;

      // Sıfır width kontrolü - resimler yüklenmediyse bekle
      if (contentWidth === 0) {
        setImagesLoaded(false);
        return;
      }

      // İlk pozisyonları ayarla
      position1Ref.current = 0;
      position2Ref.current = contentWidth;

      // Initial transforms uygula
      scrollRef1.current.style.transform = `translateX(0px)`;
      scrollRef2.current.style.transform = `translateX(${contentWidth}px)`;

      const animate = () => {
        position1Ref.current -= scrollSpeed;
        position2Ref.current -= scrollSpeed;

        if (position1Ref.current <= -contentWidth) {
          position1Ref.current = position2Ref.current + contentWidth;
        }
        if (position2Ref.current <= -contentWidth) {
          position2Ref.current = position1Ref.current + contentWidth;
        }

        if (scrollRef1.current && scrollRef2.current) {
          scrollRef1.current.style.transform = `translateX(${position1Ref.current}px)`;
          scrollRef2.current.style.transform = `translateX(${position2Ref.current}px)`;
        }

        animationFrameRef.current = requestAnimationFrame(animate);
      };

      animationFrameRef.current = requestAnimationFrame(animate);
    }, 100);

    return () => {
      clearTimeout(initTimer);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [imagesLoaded, activeCompanies.length]);

  if (!activeCompanies.length) {
    return null;
  }

  const getLogoSize = (size: string | null | undefined) => {
    switch (size) {
      case 'small':
        return 'clamp(2rem, 3vw, 3rem)'; // 32-48px responsive
      case 'large':
        return 'clamp(4rem, 5vw, 5rem)'; // 64-80px responsive
      case 'medium':
      default:
        return 'clamp(3rem, 4vw, 4rem)'; // 48-64px responsive
    }
  };

  const getObjectFit = (fit: string | null | undefined): React.CSSProperties['objectFit'] => {
    switch (fit) {
      case 'cover':
        return 'cover';
      case 'fill':
        return 'fill';
      case 'contain':
      default:
        return 'contain';
    }
  };

  const renderLogos = () => activeCompanies.map((company) => {
    const logoHeight = getLogoSize(company.logoSize);
    const objectFit = getObjectFit(company.logoFit);
    
    return (
      <a
        key={company.id}
        href={company.websiteUrl || '#'}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-shrink-0 flex items-center justify-center transition-opacity hover:opacity-80 mx-4"
        style={{ 
          minWidth: 'clamp(6rem, 10vw, 10rem)',
          maxWidth: 'clamp(8rem, 15vw, 12rem)'
        }}
        data-testid={`company-link-${company.id}`}
      >
        <img
          src={company.logoUrl}
          alt={company.name}
          style={{
            height: logoHeight,
            width: '100%',
            objectFit: objectFit,
          }}
        />
      </a>
    );
  });

  return (
    <div className="bg-card border-b border-border py-6 overflow-hidden" ref={containerRef}>
      <div className="relative h-20 flex items-center">
        {/* İlk DIV - JavaScript ile kayacak */}
        <div ref={scrollRef1} className="absolute whitespace-nowrap flex items-center gap-4">
          {renderLogos()}
        </div>
        {/* İkinci DIV - JavaScript ile kayacak (kesintisiz döngü için) */}
        <div ref={scrollRef2} className="absolute whitespace-nowrap flex items-center gap-4">
          {renderLogos()}
        </div>
      </div>
    </div>
  );
}
