import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import Header from '@/components/public/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Dices, Coins, TrendingUp, TrendingDown, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface GameHistory {
  id: number;
  gameType: string;
  betAmount: number;
  winAmount: number;
  result: 'win' | 'lose' | 'draw';
  gameData: {
    dice1: number;
    dice2: number;
    total: number;
    isEven: boolean;
  };
  createdAt: string;
}

export default function DiceGame() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const [betAmount, setBetAmount] = useState(100);
  const [selectedGuess, setSelectedGuess] = useState<'even' | 'odd'>('even');
  const [isRolling, setIsRolling] = useState(false);
  const [dice1Value, setDice1Value] = useState(1);
  const [dice2Value, setDice2Value] = useState(1);
  const [showResult, setShowResult] = useState(false);
  const [lastResult, setLastResult] = useState<'win' | 'lose' | null>(null);
  const [winAmount, setWinAmount] = useState(0);

  const { data: settings } = useQuery({
    queryKey: ['/api/games/dice/settings'],
  });

  const { data: userPoints, refetch: refetchPoints } = useQuery<number>({
    queryKey: ['/api/user/points'],
    enabled: isAuthenticated,
  });

  const { data: history } = useQuery<GameHistory[]>({
    queryKey: ['/api/games/history'],
  });

  const playMutation = useMutation({
    mutationFn: async (data: { betAmount: number; gameData: { guess: 'even' | 'odd' } }) => {
      const res = await apiRequest('POST', '/api/games/dice/play', data);
      return await res.json();
    },
    onSuccess: (data: any) => {
      setIsRolling(true);
      setShowResult(false);

      const { gameData, result, winAmount: won } = data;
      
      setTimeout(() => {
        setDice1Value(gameData.dice1);
      }, 300);

      setTimeout(() => {
        setDice2Value(gameData.dice2);
      }, 600);

      setTimeout(() => {
        setIsRolling(false);
        setLastResult(result);
        setWinAmount(won);
        setShowResult(true);
        refetchPoints();
        queryClient.invalidateQueries({ queryKey: ['/api/games/history'] });
      }, 1500);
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

  const handlePlay = () => {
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

    setShowResult(false);
    playMutation.mutate({
      betAmount,
      gameData: { guess: selectedGuess },
    });
  };

  const getDiceFace = (value: number) => {
    const dots: Record<number, number[][]> = {
      1: [[1, 1]],
      2: [[0, 0], [2, 2]],
      3: [[0, 0], [1, 1], [2, 2]],
      4: [[0, 0], [0, 2], [2, 0], [2, 2]],
      5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
      6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
    };

    return (
      <div className="relative w-20 h-20 bg-gradient-to-br from-red-500 to-red-700 rounded-lg shadow-2xl grid grid-cols-3 grid-rows-3 gap-1 p-3">
        {Array.from({ length: 9 }).map((_, idx) => {
          const row = Math.floor(idx / 3);
          const col = idx % 3;
          const shouldShow = dots[value]?.some(([r, c]) => r === row && c === col);

          return (
            <div
              key={idx}
              className={`rounded-full transition-all ${
                shouldShow ? 'bg-white shadow-lg' : 'bg-transparent'
              }`}
            />
          );
        })}
      </div>
    );
  };

  const diceHistory = history?.filter(h => h.gameType === 'dice').slice(0, 5) || [];

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => setLocation('/oyunlar')}
            data-testid="button-back-to-games"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Oyunlara Dön
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Game Area */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg">
                      <Dices className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle data-testid="title-dice-game">Zar Oyunu</CardTitle>
                      <CardDescription>Tek ya da Çift Tahmin Et!</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-lg">
                    <Coins className="h-5 w-5 text-primary" />
                    <span className="font-bold text-lg" data-testid="text-balance">
                      {userPoints?.toLocaleString() || 0}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Dice Display */}
                <div className="flex items-center justify-center gap-8 py-12 bg-gradient-to-br from-card to-muted/20 rounded-lg">
                  <motion.div
                    animate={isRolling ? { rotateX: 360, rotateY: 360 } : {}}
                    transition={{ duration: 0.5, repeat: isRolling ? Infinity : 0 }}
                    data-testid="dice-1"
                  >
                    {getDiceFace(dice1Value)}
                  </motion.div>
                  <motion.div
                    animate={isRolling ? { rotateX: 360, rotateY: 360 } : {}}
                    transition={{ duration: 0.5, delay: 0.1, repeat: isRolling ? Infinity : 0 }}
                    data-testid="dice-2"
                  >
                    {getDiceFace(dice2Value)}
                  </motion.div>
                </div>

                {/* Result Display */}
                <AnimatePresence>
                  {showResult && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8, y: -20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className={`text-center p-6 rounded-lg ${
                        lastResult === 'win'
                          ? 'bg-green-500/20 border-2 border-green-500'
                          : 'bg-red-500/20 border-2 border-red-500'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-2 mb-2">
                        {lastResult === 'win' ? (
                          <>
                            <TrendingUp className="h-6 w-6 text-green-500" />
                            <p className="text-2xl font-bold text-green-500" data-testid="text-win">
                              KAZANDINIZ!
                            </p>
                          </>
                        ) : (
                          <>
                            <TrendingDown className="h-6 w-6 text-red-500" />
                            <p className="text-2xl font-bold text-red-500" data-testid="text-lose">
                              KAYBETTİNİZ
                            </p>
                          </>
                        )}
                      </div>
                      <p className="text-lg">
                        Toplam: {dice1Value + dice2Value} ({(dice1Value + dice2Value) % 2 === 0 ? 'Çift' : 'Tek'})
                      </p>
                      {lastResult === 'win' && (
                        <p className="text-xl font-bold text-green-500 mt-2" data-testid="text-win-amount">
                          +{winAmount} Puan
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Bet Controls */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="betAmount">Bahis Miktarı</Label>
                    <Input
                      id="betAmount"
                      type="number"
                      value={betAmount}
                      onChange={(e) => setBetAmount(parseInt(e.target.value) || 0)}
                      min={settings?.minBet || 10}
                      max={settings?.maxBet || 1000}
                      disabled={isRolling}
                      data-testid="input-bet-amount"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Min: {settings?.minBet || 10} | Max: {settings?.maxBet || 1000}
                    </p>
                  </div>

                  <div>
                    <Label>Tahmininiz</Label>
                    <div className="grid grid-cols-2 gap-4 mt-2">
                      <Button
                        variant={selectedGuess === 'even' ? 'default' : 'outline'}
                        onClick={() => setSelectedGuess('even')}
                        disabled={isRolling}
                        className="h-16 text-lg"
                        data-testid="button-even"
                      >
                        ÇİFT
                      </Button>
                      <Button
                        variant={selectedGuess === 'odd' ? 'default' : 'outline'}
                        onClick={() => setSelectedGuess('odd')}
                        disabled={isRolling}
                        className="h-16 text-lg"
                        data-testid="button-odd"
                      >
                        TEK
                      </Button>
                    </div>
                  </div>

                  <Button
                    onClick={handlePlay}
                    disabled={isRolling || playMutation.isPending}
                    className="w-full h-14 text-lg"
                    data-testid="button-play"
                  >
                    {isRolling ? 'Zarlar Atılıyor...' : 'OYNA'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - History */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Son Oyunlar</CardTitle>
                <CardDescription>Son 5 oyununuz</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {diceHistory.length > 0 ? (
                  diceHistory.map((game) => (
                    <div
                      key={game.id}
                      className={`p-3 rounded-lg border ${
                        game.result === 'win'
                          ? 'bg-green-500/10 border-green-500/50'
                          : 'bg-red-500/10 border-red-500/50'
                      }`}
                      data-testid={`history-item-${game.id}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">
                          {game.gameData.total} ({game.gameData.isEven ? 'Çift' : 'Tek'})
                        </span>
                        <span
                          className={`text-sm font-bold ${
                            game.result === 'win' ? 'text-green-500' : 'text-red-500'
                          }`}
                        >
                          {game.result === 'win' ? `+${game.winAmount}` : `-${game.betAmount}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Bahis: {game.betAmount}</span>
                        <span>•</span>
                        <span>
                          {new Date(game.createdAt).toLocaleString('tr-TR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Henüz oyun geçmişiniz yok
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Nasıl Oynanır?</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>• Bahis miktarınızı belirleyin</p>
                <p>• Tek veya Çift tahmini yapın</p>
                <p>• Zarların toplamı tahmin ettiğiniz gibi gelirse kazanırsınız</p>
                <p>• Kazanç: Bahis x 2</p>
                <p className="text-xs text-yellow-600 mt-4">
                  ⚡ RTP: {settings?.rtpPercentage || 95}%
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
