import { Card, CardContent } from "@/components/ui/card";
import { ExternalLink, ArrowRight } from "lucide-react";
import type { Card as CardType } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

interface PromotionalCardProps {
  card: CardType;
}

export default function PromotionalCard({ card }: PromotionalCardProps) {
  const handleClick = async () => {
    try {
      await Promise.all([
        apiRequest('POST', `/api/cards/${card.id}/click`, {}),
        apiRequest('POST', '/api/analytics/card-click', { cardId: card.id }),
      ]);
    } catch (error) {
      console.error("Failed to track click:", error);
    }
  };

  const cardStyle: React.CSSProperties = {
    background: card.backgroundImageUrl
      ? `url(${card.backgroundImageUrl})`
      : card.backgroundColor || 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };

  return (
    <a
      href={card.link}
      target={card.linkTarget}
      rel="noopener noreferrer"
      onClick={handleClick}
      data-testid={`card-${card.id}`}
      className="group block"
    >
      <Card className="hover-elevate active-elevate-2 transition-all duration-300 overflow-hidden h-full cursor-pointer border-4 border-primary/30 hover:border-primary hover:shadow-[0_0_25px_rgba(255,110,48,0.5)] relative rounded-[32px]">
        <CardContent className="p-0 relative rounded-[32px]" style={cardStyle}>
          {/* Enhanced gradient overlay with neon glow */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/80 rounded-[32px]"></div>
          
          {/* Animated border glow effect */}
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-primary/20 via-transparent to-accent/20 rounded-[32px]"></div>
          
          {/* Content */}
          <div className="relative z-10 flex flex-col items-center justify-center min-h-[240px] p-5">
            {card.logoUrl && (
              <div className="mb-3">
                <img
                  src={card.logoUrl}
                  alt={card.title}
                  className="h-20 w-auto object-contain"
                  data-testid={`card-logo-${card.id}`}
                />
              </div>
            )}
            
            <h3 className="text-white text-2xl font-black text-center mb-3 drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] tracking-tight group-hover:text-primary/90 transition-colors duration-300">
              {card.title}
            </h3>
            
            {card.subtitle && (
              <p className="text-white/95 text-center text-lg font-semibold drop-shadow-lg max-w-sm leading-relaxed">
                {card.subtitle}
              </p>
            )}
            
            {/* Decorative accent line */}
            <div className="mt-6 h-1 w-24 bg-gradient-to-r from-primary via-accent to-primary rounded-full group-hover:w-32 transition-all duration-300"></div>
          </div>
        </CardContent>
      </Card>
    </a>
  );
}
