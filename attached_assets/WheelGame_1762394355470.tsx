import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import Header from '@/components/public/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Disc3, Coins, TrendingUp, TrendingDown, ArrowLeft, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

const SEGMENTS = [
  { multiplier: 0, color: '#ef4444', label: '0x' },
  { multiplier: 2, color: '#10b981', label: '2x' },
  { multiplier: 0, color: '#ef4444', label: '0x' },
  { multiplier: 5, color: '#3b82f6', label: '5x' },
  { multiplier: 0, color: '#ef4444', label: '0x' },
  { multiplier: 10, color: '#8b5cf6', label: '10x' },
  { multiplier: 0, color: '#ef4444', label: '0x' },
  { multiplier: 3, color: '#10b981', label: '3x' },
  { multiplier: 0, color: '#ef4444', label: '0x' },
  { multiplier: 20, color: '#f59e0b', label: '20x' },
  { multiplier: 0, color: '#ef4444', label: '0x' },
  { multiplier: 50, color: '#ec4899', label: '50x' },
];

export default function WheelGame() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [betAmount, setBetAmount] = useState(100);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [gameResult, setGameResult] = useState<'win' | 'lose' | null>(null);
  const [winAmount, setWinAmount] = useState(0);
  const [wonMultiplier, setWonMultiplier] = useState(0);

  const { data: settings } = useQuery({
    queryKey: ['/api/games/wheel/settings'],
  });

  const { data: userPoints, refetch: refetchPoints } = useQuery<number>({
    queryKey: ['/api/user/points'],
    enabled: isAuthenticated,
  });

  const playMutation = useMutation({
    mutationFn: async (bet: number) => {
      const res = await apiRequest('POST', '/api/games/wheel/play', { betAmount: bet, gameData: {} });
      return await res.json();
    },
    onSuccess: (data) => {
      const { gameData, result, winAmount: won } = data;
      const targetMultiplier = gameData.multiplier;
      const segmentIndex = gameData.segmentIndex; // Backend'den gelen doğru index

      console.log('🎯 Backend Response:', { multiplier: targetMultiplier, segmentIndex, result, winAmount: won });

      setIsSpinning(true);
      setGameResult(null);

      // Çentik üstte (0°), segmentler saat yönünde yerleştirilmiş
      const degreesPerSegment = 360 / SEGMENTS.length; // 30°
      const segmentCenterAngle = segmentIndex * degreesPerSegment + degreesPerSegment / 2;
      
      // Mevcut rotasyonu normalize et (0-360 arası)
      const normalized = ((rotation % 360) + 360) % 360;
      
      // Hedef segmente ulaşmak için gereken ek açı
      const extra = ((360 - normalized + segmentCenterAngle) % 360);
      
      // Çarkı saat yönünde döndür (POZİTİF açı)
      const spins = 5 + Math.random() * 2;
      const finalRotation = rotation + 360 * spins + extra;

      console.log('🎯', { segmentIndex, multiplier: targetMultiplier, segment: SEGMENTS[segmentIndex] });
      console.log('📐', { normalized, segmentCenterAngle, extra, finalRotation });

      setTimeout(() => {
        setRotation(finalRotation);
      }, 100);

      setTimeout(() => {
        setIsSpinning(false);
        setGameResult(result);
        setWinAmount(won);
        setWonMultiplier(targetMultiplier);
        refetchPoints();
        queryClient.invalidateQueries({ queryKey: ['/api/games/history'] });
      }, 5500);
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Oyun oynanamadı',
        variant: 'destructive',
      });
    },
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation('/giris');
    }
  }, [isAuthenticated, setLocation]);

  const handleSpin = () => {
    if (!settings) return;

    if (betAmount < settings.minBet || betAmount > settings.maxBet) {
      toast({
        title: 'Geçersiz Bahis',
        description: `Bahis ${settings.minBet} ile ${settings.maxBet} puan arasında olmalı`,
        variant: 'destructive',
      });
      return;
    }

    if ((userPoints || 0) < betAmount) {
      toast({
        title: 'Yetersiz Bakiye',
        description: 'Bakiyeniz bu bahis için yeterli değil',
        variant: 'destructive',
      });
      return;
    }

    setGameResult(null);
    playMutation.mutate(betAmount);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent" data-testid="title-wheel">
                Çarkıfelek
              </h1>
              <p className="text-muted-foreground mt-2">Çarkı çevir, şansını dene!</p>
            </div>
            <Button variant="outline" onClick={() => setLocation('/oyunlar')} data-testid="button-back">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Geri
            </Button>
          </div>

          {/* Bakiye */}
          <div className="flex justify-center mb-8">
            <div className="flex items-center gap-2 bg-card px-6 py-3 rounded-lg border">
              <Coins className="h-5 w-5 text-primary" />
              <span className="text-lg font-bold" data-testid="text-balance">
                {userPoints?.toLocaleString() || 0} Puan
              </span>
            </div>
          </div>

          {/* Wheel */}
          <div className="relative w-full max-w-xl mx-auto mb-8">
            {/* Pointer - Üstte ortada */}
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20">
              <div 
                className="w-0 h-0 border-l-[25px] border-l-transparent border-r-[25px] border-r-transparent border-t-[50px] border-t-yellow-400"
                style={{
                  filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))',
                }}
              />
            </div>

            {/* Wheel Container */}
            <div className="relative aspect-square">
              <div
                className="absolute inset-0 rounded-full overflow-hidden shadow-2xl"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: isSpinning ? 'transform 5s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
                }}
                data-testid="wheel-container"
              >
                {SEGMENTS.map((segment, index) => {
                  const angle = (360 / SEGMENTS.length) * index;
                  const angleRad = (angle * Math.PI) / 180;
                  const nextAngleRad = ((angle + 360 / SEGMENTS.length) * Math.PI) / 180;
                  const segmentAngle = 360 / SEGMENTS.length;
                  
                  return (
                    <div
                      key={index}
                      className="absolute inset-0"
                      style={{
                        transform: `rotate(${angle}deg)`,
                        clipPath: `polygon(50% 50%, 50% 0%, ${50 + 50 * Math.sin(nextAngleRad - angleRad)}% ${50 - 50 * Math.cos(nextAngleRad - angleRad)}%)`,
                        backgroundColor: segment.color,
                      }}
                    >
                      <div
                        className="absolute w-full h-full flex items-start justify-center pt-[15%]"
                        style={{
                          transform: `rotate(${segmentAngle / 2}deg)`,
                        }}
                      >
                        <span 
                          className="text-white font-black"
                          style={{ 
                            fontSize: '2rem',
                            textShadow: '0 0 12px rgba(0,0,0,1), 0 0 8px rgba(0,0,0,1), 2px 2px 6px rgba(0,0,0,0.9), -2px -2px 6px rgba(0,0,0,0.9)',
                            WebkitTextStroke: '2px rgba(0,0,0,0.8)',
                            paintOrder: 'stroke fill',
                          }}
                        >
                          {segment.label}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {/* Center circle */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full border-4 border-yellow-700 shadow-xl flex items-center justify-center">
                  <Disc3 className="h-10 w-10 text-white" />
                </div>
              </div>

              {/* Outer glow ring */}
              <div className={`absolute inset-0 rounded-full ${isSpinning ? 'animate-pulse' : ''}`}
                style={{
                  boxShadow: isSpinning ? '0 0 60px rgba(59, 130, 246, 0.6)' : '0 0 30px rgba(251, 191, 36, 0.4)',
                }}
              />
            </div>
          </div>

          {/* Kontroller */}
          <Card>
            <CardContent className="pt-6">
              {!isSpinning && !gameResult && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="bet">Bahis Miktarı</Label>
                    <Input
                      id="bet"
                      type="number"
                      value={betAmount}
                      onChange={(e) => setBetAmount(parseInt(e.target.value) || 0)}
                      min={settings?.minBet || 10}
                      max={settings?.maxBet || 1000}
                      data-testid="input-bet-amount"
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      Min: {settings?.minBet} - Max: {settings?.maxBet} Puan
                    </p>
                  </div>
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleSpin}
                    disabled={playMutation.isPending}
                    data-testid="button-spin"
                  >
                    <Disc3 className="h-5 w-5 mr-2" />
                    {playMutation.isPending ? 'Çevriliyor...' : 'Çarkı Çevir'}
                  </Button>
                </div>
              )}

              {isSpinning && (
                <div className="text-center py-8">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  >
                    <Disc3 className="h-16 w-16 text-primary mx-auto" />
                  </motion.div>
                  <p className="text-lg font-semibold mt-4">Çark dönüyor...</p>
                </div>
              )}

              {!isSpinning && gameResult && (
                <div className="space-y-4">
                  <div className="text-center py-6">
                    {gameResult === 'win' ? (
                      <div className="space-y-2">
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 200 }}
                        >
                          <Sparkles className="h-16 w-16 text-yellow-500 mx-auto" />
                        </motion.div>
                        <p className="text-2xl font-bold text-green-600">Kazandın!</p>
                        <p className="text-xl">+{winAmount.toLocaleString()} Puan</p>
                        <p className="text-muted-foreground">{wonMultiplier}x çarpan</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <TrendingDown className="h-16 w-16 text-red-600 mx-auto" />
                        <p className="text-2xl font-bold text-red-600">Bu sefer olmadı</p>
                        <p className="text-xl">-{betAmount.toLocaleString()} Puan</p>
                        <p className="text-muted-foreground">0x</p>
                      </div>
                    )}
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setGameResult(null);
                      setRotation(0);
                    }}
                    data-testid="button-new-spin"
                  >
                    Tekrar Çevir
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Ödül Tablosu */}
          <Card className="mt-8 bg-card/50">
            <CardHeader>
              <CardTitle>Ödül Tablosu</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                {Array.from(new Set(SEGMENTS.filter(s => s.multiplier > 0).map(s => s.multiplier)))
                  .sort((a, b) => b - a)
                  .map((mult, idx) => (
                    <div
                      key={idx}
                      className="text-center p-3 rounded-lg border bg-card"
                    >
                      <p className="text-2xl font-bold text-primary">{mult}x</p>
                      <p className="text-xs text-muted-foreground">
                        {mult * betAmount} puan
                      </p>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
