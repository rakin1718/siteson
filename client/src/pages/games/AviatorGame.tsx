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
import { Plane, Coins, TrendingUp, TrendingDown, ArrowLeft, Rocket } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AviatorGame() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  const [betAmount, setBetAmount] = useState(100);
  const [gamePhase, setGamePhase] = useState<'betting' | 'flying' | 'result'>('betting');
  const [currentMultiplier, setCurrentMultiplier] = useState(1);
  const [crashPoint, setCrashPoint] = useState(0);
  const [gameResult, setGameResult] = useState<'win' | 'lose' | null>(null);
  const [winAmount, setWinAmount] = useState(0);
  const [finalMultiplier, setFinalMultiplier] = useState(0);

  const { data: settings } = useQuery({
    queryKey: ['/api/games/aviator/settings'],
  });

  const { data: userPoints, refetch: refetchPoints } = useQuery<number>({
    queryKey: ['/api/user/points'],
    enabled: isAuthenticated,
  });

  // Start flight mutation
  const startMutation = useMutation({
    mutationFn: async (bet: number) => {
      const res = await apiRequest('POST', '/api/games/aviator/start', { betAmount: bet });
      return await res.json();
    },
    onSuccess: (data) => {
      setCrashPoint(data.crashPoint);
      setGamePhase('flying');
      setCurrentMultiplier(1);
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Oyun başlatılamadı',
        variant: 'destructive',
      });
    },
  });

  // Cash out mutation
  const cashOutMutation = useMutation({
    mutationFn: async (multiplier: number) => {
      const res = await apiRequest('POST', '/api/games/aviator/cashout', { multiplier });
      return await res.json();
    },
    onSuccess: (data) => {
      setGamePhase('result');
      setGameResult(data.result);
      setWinAmount(data.winAmount);
      setFinalMultiplier(data.cashedOutAt);
      refetchPoints();
      queryClient.invalidateQueries({ queryKey: ['/api/games/history'] });
      
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Cash out başarısız',
        variant: 'destructive',
      });
    },
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation('/giris');
    }
  }, [isAuthenticated, setLocation]);

  useEffect(() => {
    if (gamePhase === 'flying') {
      animateFlight();
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gamePhase]);

  const animateFlight = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let multiplier = 1;
    const startTime = Date.now();

    const draw = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      multiplier = 1 + elapsed * 0.6; // Increases by 0.6x per second
      setCurrentMultiplier(multiplier);

      const width = canvas.width;
      const height = canvas.height;

      // Clear canvas
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#0f172a');
      gradient.addColorStop(1, '#1e293b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Draw grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      for (let i = 0; i < width; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
      }
      for (let i = 0; i < height; i += 50) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(width, i);
        ctx.stroke();
      }

      // Draw curve
      const curveGradient = ctx.createLinearGradient(0, 0, elapsed * 100, 0);
      curveGradient.addColorStop(0, '#3b82f6');
      curveGradient.addColorStop(1, '#8b5cf6');
      ctx.strokeStyle = curveGradient;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = 0; x < elapsed * 100; x++) {
        const y = height - (Math.log(1 + x / 50) * 100);
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Draw plane
      const planeX = elapsed * 100;
      const planeY = height - (Math.log(1 + planeX / 50) * 100);
      
      // Plane glow
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#ef4444';
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 32px Arial';
      ctx.fillText('✈️', planeX - 16, planeY);
      ctx.shadowBlur = 0;

      // Draw multiplier (big and animated)
      const pulseScale = 1 + Math.sin(elapsed * 5) * 0.05;
      ctx.save();
      ctx.translate(width / 2, 60);
      ctx.scale(pulseScale, pulseScale);
      
      // Multiplier shadow
      ctx.shadowBlur = 15;
      ctx.shadowColor = multiplier > crashPoint / 100 ? '#ef4444' : '#10b981';
      ctx.fillStyle = multiplier > crashPoint / 100 ? '#ef4444' : '#10b981';
      ctx.font = 'bold 48px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${multiplier.toFixed(2)}x`, 0, 0);
      ctx.restore();

      // Check if crashed
      if (multiplier >= crashPoint / 100) {
        // CRASH!
        setGamePhase('result');
        setGameResult('lose');
        setWinAmount(0);
        setFinalMultiplier(crashPoint / 100);
        refetchPoints();
        queryClient.invalidateQueries({ queryKey: ['/api/games/history'] });
        
        // Draw explosion
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 64px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('💥 PATLA DI!', width / 2, height / 2);
        return;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
  };

  useEffect(() => {
    if (gamePhase === 'betting') {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#0f172a');
      gradient.addColorStop(1, '#1e293b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Bahis Yapın ve Uçuşu Başlatın', canvas.width / 2, canvas.height / 2);
    }
  }, [gamePhase]);

  const handleStart = () => {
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

    startMutation.mutate(betAmount);
  };

  const handleCashOut = () => {
    if (gamePhase !== 'flying') return;
    cashOutMutation.mutate(Math.floor(currentMultiplier * 100));
  };

  const handleNewGame = () => {
    setGamePhase('betting');
    setCurrentMultiplier(1);
    setCrashPoint(0);
    setGameResult(null);
    setWinAmount(0);
    setFinalMultiplier(0);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent" data-testid="title-aviator">
                Aviator
              </h1>
              <p className="text-muted-foreground mt-2">Uçağın düşmeden önce parayı çek!</p>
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

          {/* Canvas */}
          <Card className="mb-8 overflow-hidden">
            <CardContent className="p-0">
              <canvas
                ref={canvasRef}
                width={800}
                height={400}
                className="w-full bg-slate-900"
                data-testid="canvas-aviator"
              />
            </CardContent>
          </Card>

          {/* Kontroller */}
          <Card>
            <CardContent className="pt-6">
              {gamePhase === 'betting' && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="bet">Bahis Miktarı</Label>
                    <Input
                      id="bet"
                      type="number"
                      value={betAmount}
                      onChange={(e) => setBetAmount(parseInt(e.target.value) || 0)}
                      min={settings?.minBet || 10}
                      max={settings?.maxBet || 5000}
                      data-testid="input-bet-amount"
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      Min: {settings?.minBet} - Max: {settings?.maxBet} Puan
                    </p>
                  </div>
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleStart}
                    disabled={startMutation.isPending}
                    data-testid="button-start"
                  >
                    <Rocket className="h-5 w-5 mr-2" />
                    {startMutation.isPending ? 'Başlatılıyor...' : 'Uçuşu Başlat'}
                  </Button>
                </div>
              )}

              {gamePhase === 'flying' && (
                <div className="space-y-4">
                  <div className="text-center py-4">
                    <p className="text-2xl font-bold text-green-600 mb-2">
                      Şu anki Kazanç: {(betAmount * currentMultiplier).toFixed(0)} Puan
                    </p>
                    <p className="text-muted-foreground">
                      Bahis: {betAmount} × {currentMultiplier.toFixed(2)} = {(betAmount * currentMultiplier).toFixed(0)}
                    </p>
                  </div>
                  <Button
                    className="w-full bg-green-600 hover:bg-green-700"
                    size="lg"
                    onClick={handleCashOut}
                    disabled={cashOutMutation.isPending}
                    data-testid="button-cashout"
                  >
                    💰 Parayı Çek - {(betAmount * currentMultiplier).toFixed(0)} Puan
                  </Button>
                </div>
              )}

              {gamePhase === 'result' && (
                <div className="space-y-4">
                  <div className="text-center py-6">
                    {gameResult === 'win' ? (
                      <div className="space-y-2">
                        <TrendingUp className="h-16 w-16 text-green-600 mx-auto" />
                        <p className="text-2xl font-bold text-green-600">Kazandın!</p>
                        <p className="text-xl">+{winAmount.toLocaleString()} Puan</p>
                        <p className="text-muted-foreground">
                          {finalMultiplier.toFixed(2)}x çarpanla çekildi
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <TrendingDown className="h-16 w-16 text-red-600 mx-auto" />
                        <p className="text-2xl font-bold text-red-600">Uçak Patladı!</p>
                        <p className="text-xl">-{betAmount.toLocaleString()} Puan</p>
                        <p className="text-muted-foreground">
                          {finalMultiplier.toFixed(2)}x'de patladı
                        </p>
                      </div>
                    )}
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleNewGame}
                    data-testid="button-new-game"
                  >
                    Yeni Uçuş
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Kurallar */}
          <Card className="mt-8 bg-card/50">
            <CardHeader>
              <CardTitle>Nasıl Oynanır?</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>• Bahis yapın ve uçuşu başlatın</p>
              <p>• Uçak yükselirken çarpan artar (1.00x, 1.50x, 2.00x...)</p>
              <p>• <strong>İstediğiniz anda "Parayı Çek" butonuna basın</strong></p>
              <p>• Uçak patlamadan çekerseniz kazanırsınız (Bahis × Çarpan)</p>
              <p>• Uçak patlarsa ve çekmemişseniz, bahsinizi kaybedersiniz</p>
              <p>• Uçak rastgele bir anda patlar - risk yönetimi önemli!</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
