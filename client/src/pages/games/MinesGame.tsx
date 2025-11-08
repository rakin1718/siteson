import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/public/Header';
import { ArrowLeft, Bomb, Coins, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const GRID_SIZE = 25; // 5x5

interface GameSetting {
  id: number;
  gameType: string;
  gameName: string;
  rtpPercentage: number;
  minBet: number;
  maxBet: number;
  isActive: boolean;
}

export default function MinesGame() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const [mineCount, setMineCount] = useState(3);
  const [betAmount, setBetAmount] = useState(100);
  const [gameActive, setGameActive] = useState(false);
  const [revealedTiles, setRevealedTiles] = useState<number[]>([]);
  const [mines, setMines] = useState<number[]>([]);
  const [gameResult, setGameResult] = useState<'win' | 'lose' | null>(null);
  const [currentMultiplier, setCurrentMultiplier] = useState(1);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const { data: allSettings } = useQuery<GameSetting[]>({
    queryKey: ['/api/games/settings'],
  });
  
  const settings = allSettings?.find(s => s.gameType === 'mines');

  const { data: userPoints, refetch: refetchPoints } = useQuery<number>({
    queryKey: ['/api/user/points'],
    enabled: isAuthenticated,
  });

  const startGameMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/games/mines/start', { 
        betAmount, 
        mineCount 
      });
      return await res.json();
    },
    onSuccess: (data) => {
      setGameActive(true);
      setRevealedTiles([]);
      setMines([]);
      setGameResult(null);
      setCurrentMultiplier(1);
      setSessionId(data.sessionId);
      refetchPoints();
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Oyun başlatılamadı',
        variant: 'destructive',
      });
    },
  });

  const revealTileMutation = useMutation({
    mutationFn: async (position: number) => {
      const res = await apiRequest('POST', '/api/games/mines/reveal', {
        sessionId,
        position,
      });
      return await res.json();
    },
    onSuccess: (data) => {
      if (data.result === 'mine') {
        setMines(data.allMines);
        setRevealedTiles([...revealedTiles, data.position]);
        setGameResult('lose');
        setGameActive(false);
        refetchPoints();
        queryClient.invalidateQueries({ queryKey: ['/api/games/history'] });
      } else {
        setRevealedTiles([...revealedTiles, data.position]);
        setCurrentMultiplier(data.multiplier);
      }
    },
  });

  const cashOutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/games/mines/cashout', { sessionId });
      return await res.json();
    },
    onSuccess: (data) => {
      setGameResult('win');
      setGameActive(false);
      setMines(data.allMines);
      refetchPoints();
      queryClient.invalidateQueries({ queryKey: ['/api/games/history'] });
      toast({
        title: 'Kazandın!',
        description: `+${data.winAmount} Puan`,
      });
    },
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation('/giris');
    }
  }, [isAuthenticated, setLocation]);

  const handleTileClick = (index: number) => {
    if (!gameActive || revealedTiles.includes(index) || revealTileMutation.isPending) return;
    revealTileMutation.mutate(index);
  };

  const getTileState = (index: number) => {
    if (mines.includes(index)) return 'mine';
    if (revealedTiles.includes(index)) return 'safe';
    return 'hidden';
  };

  const currentWinAmount = Math.floor(betAmount * currentMultiplier);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent" data-testid="title-mines">
                Mayın Tarlası
              </h1>
              <p className="text-muted-foreground mt-2">Güvenli kareleri bul, bombalardan kaçın!</p>
            </div>
            <Button variant="outline" onClick={() => setLocation('/oyunlar')} data-testid="button-back">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Geri
            </Button>
          </div>

          <div className="flex justify-center mb-8">
            <div className="flex items-center gap-2 bg-card px-6 py-3 rounded-lg border">
              <Coins className="h-5 w-5 text-primary" />
              <span className="text-lg font-bold" data-testid="text-balance">
                {userPoints?.toLocaleString() || 0} Puan
              </span>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <Card>
              <CardHeader>
                <CardTitle>Oyun Ayarları</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Bahis Miktarı</Label>
                  <input
                    type="number"
                    value={betAmount}
                    onChange={(e) => setBetAmount(parseInt(e.target.value) || 0)}
                    min={settings?.minBet || 10}
                    max={settings?.maxBet || 1000}
                    disabled={gameActive}
                    className="w-full px-3 py-2 border rounded-md bg-background text-foreground"
                    data-testid="input-bet-amount"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Min: {settings?.minBet} - Max: {settings?.maxBet} Puan
                  </p>
                </div>

                <div>
                  <Label>Bomba Sayısı</Label>
                  <Select 
                    value={mineCount.toString()} 
                    onValueChange={(v) => setMineCount(parseInt(v))}
                    disabled={gameActive}
                  >
                    <SelectTrigger data-testid="select-mine-count">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3">3 Bomba (Kolay)</SelectItem>
                      <SelectItem value="5">5 Bomba (Orta)</SelectItem>
                      <SelectItem value="10">10 Bomba (Zor)</SelectItem>
                      <SelectItem value="15">15 Bomba (Çok Zor)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {!gameActive ? (
                  <Button 
                    className="w-full" 
                    onClick={() => startGameMutation.mutate()}
                    disabled={startGameMutation.isPending}
                    data-testid="button-start-game"
                  >
                    Oyunu Başlat
                  </Button>
                ) : (
                  <Button 
                    className="w-full" 
                    variant="default"
                    onClick={() => cashOutMutation.mutate()}
                    disabled={cashOutMutation.isPending || revealedTiles.length === 0}
                    data-testid="button-cashout"
                  >
                    Para Çek ({currentWinAmount} Puan - {currentMultiplier.toFixed(2)}x)
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Nasıl Oynanır?</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>• Bahis miktarını ve bomba sayısını seç</p>
                <p>• Güvenli kareleri bulmaya çalış</p>
                <p>• Her güvenli kare kazancını artırır</p>
                <p>• Bombaya basarsan kaybedersin</p>
                <p>• İstediğin zaman "Para Çek" ile kazan</p>
                <p>• Daha fazla bomba = daha yüksek kazanç</p>
              </CardContent>
            </Card>
          </div>

          {/* Game Grid */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-5 gap-2 max-w-md mx-auto">
                {Array.from({ length: GRID_SIZE }).map((_, index) => {
                  const state = getTileState(index);
                  return (
                    <motion.button
                      key={index}
                      onClick={() => handleTileClick(index)}
                      disabled={!gameActive || state !== 'hidden'}
                      className={`
                        aspect-square rounded-lg border-2 flex items-center justify-center text-2xl font-bold
                        transition-all duration-200
                        ${state === 'hidden' ? 'bg-card hover:bg-accent cursor-pointer border-border' : ''}
                        ${state === 'safe' ? 'bg-green-500 border-green-600 text-white' : ''}
                        ${state === 'mine' ? 'bg-red-500 border-red-600 text-white' : ''}
                        disabled:cursor-not-allowed
                      `}
                      whileHover={state === 'hidden' && gameActive ? { scale: 1.05 } : {}}
                      whileTap={state === 'hidden' && gameActive ? { scale: 0.95 } : {}}
                      data-testid={`tile-${index}`}
                    >
                      <AnimatePresence mode="wait">
                        {state === 'safe' && (
                          <motion.div
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0 }}
                          >
                            <Star className="h-6 w-6" />
                          </motion.div>
                        )}
                        {state === 'mine' && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: [0, 1.2, 1] }}
                            exit={{ scale: 0 }}
                          >
                            <Bomb className="h-6 w-6" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  );
                })}
              </div>

              {gameResult && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 text-center"
                >
                  {gameResult === 'win' && (
                    <div className="text-2xl font-bold text-green-500">
                      Kazandın! +{currentWinAmount} Puan
                    </div>
                  )}
                  {gameResult === 'lose' && (
                    <div className="text-2xl font-bold text-red-500">
                      Kaybettin! Bombaya bastın.
                    </div>
                  )}
                </motion.div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
