import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SiteSetting } from "@shared/schema";

export default function TextMarquee() {
  const { data: siteSettings } = useQuery<SiteSetting[]>({
    queryKey: ['/api/site-settings'],
  });

  const scrollRef1 = useRef<HTMLDivElement>(null);
  const scrollRef2 = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();
  const position1Ref = useRef(0);
  const position2Ref = useRef(0);

  const marqueeText = siteSettings?.find(s => s.key === 'marqueeText')?.value || "Hoş Geldiniz! En İyi Promosyonlar Burada!";

  useEffect(() => {
    if (!scrollRef1.current || !scrollRef2.current) return;

    const scrollSpeed = 0.8; // Piksel/frame
    let initialized = false;

    const initializeAnimation = () => {
      if (!scrollRef1.current || !scrollRef2.current || initialized) return;
      
      const contentWidth = scrollRef1.current.offsetWidth;
      
      // contentWidth 0 ise DOM henüz hazır değil - bekle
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
  }, [marqueeText]);

  const renderContent = () => (
    <>
      <span className="text-lg font-semibold text-foreground mx-8">
        {marqueeText}
      </span>
      <span className="text-primary text-2xl mx-8">★</span>
      <span className="text-lg font-semibold text-foreground mx-8">
        Yüksek Oranlar ve Bonuslar
      </span>
      <span className="text-primary text-2xl mx-8">★</span>
      <span className="text-lg font-semibold text-foreground mx-8">
        Güvenilir ve Hızlı Ödeme
      </span>
      <span className="text-primary text-2xl mx-8">★</span>
      <span className="text-lg font-semibold text-foreground mx-8">
        7/24 Canlı Destek
      </span>
      <span className="text-primary text-2xl mx-8">★</span>
    </>
  );

  return (
    <div className="bg-primary/10 border-b border-primary/20 py-3 overflow-hidden">
      <div className="relative h-10 flex items-center">
        {/* İlk DIV - JavaScript ile kayacak */}
        <div ref={scrollRef1} className="absolute whitespace-nowrap flex items-center">
          {renderContent()}
        </div>
        {/* İkinci DIV - JavaScript ile kayacak (kesintisiz döngü için) */}
        <div ref={scrollRef2} className="absolute whitespace-nowrap flex items-center">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}
