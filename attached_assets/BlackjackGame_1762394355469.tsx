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
import { Spade, Coins, TrendingUp, TrendingDown, ArrowLeft, Hand } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface PlayingCard {
  value: number; // 1-13 (1=As, 11=J, 12=Q, 13=K)
  suit: string;
  display: string;
}

type GamePhase = 'betting' | 'playing' | 'dealer-turn' | 'result';

const CARD_SUITS = ['♠', '♥', '♦', '♣'];
const CARD_VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const getCardDisplay = (card: PlayingCard) => card.display;
const getSuitColor = (suit: string) => {
  return suit === '♥' || suit === '♦' ? 'text-red-600' : 'text-black';
};

const calculateHandValue = (cards: PlayingCard[]): number => {
  let total = 0;
  let aces = 0;

  cards.forEach(card => {
    if (card.value === 1) {
      aces++;
      total += 11;
    } else if (card.value > 10) {
      total += 10;
    } else {
      total += card.value;
    }
  });

  // As'ları 1 olarak say eğer 21'i geçiyorsak
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }

  return total;
};

export default function BlackjackGame() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const [betAmount, setBetAmount] = useState(100);
  const [gamePhase, setGamePhase] = useState<GamePhase>('betting');
  const [playerCards, setPlayerCards] = useState<PlayingCard[]>([]);
  const [dealerCards, setDealerCards] = useState<PlayingCard[]>([]);
  const [showDealerCard, setShowDealerCard] = useState(false);
  const [gameResult, setGameResult] = useState<'win' | 'lose' | 'push' | null>(null);
  const [winAmount, setWinAmount] = useState(0);
  const [canDouble, setCanDouble] = useState(false);

  const { data: settings } = useQuery({
    queryKey: ['/api/games/blackjack/settings'],
  });

  const { data: userPoints, refetch: refetchPoints } = useQuery<number>({
    queryKey: ['/api/user/points'],
    enabled: isAuthenticated,
  });

  const dealMutation = useMutation({
    mutationFn: async (bet: number) => {
      const res = await apiRequest('POST', '/api/games/blackjack/deal', { betAmount: bet });
      return await res.json();
    },
    onSuccess: (data) => {
      setPlayerCards(data.playerCards);
      setDealerCards(data.dealerCards);
      setGamePhase('playing');
      setShowDealerCard(false);
      setCanDouble(true);
      setGameResult(null);
      
      // Blackjack kontrolü
      const playerValue = calculateHandValue(data.playerCards);
      if (playerValue === 21) {
        handleStand();
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Oyun başlatılamadı',
        variant: 'destructive',
      });
    },
  });

  const hitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/games/blackjack/hit', {});
      return await res.json();
    },
    onSuccess: (data) => {
      setPlayerCards(data.playerCards);
      setCanDouble(false);
      
      const playerValue = calculateHandValue(data.playerCards);
      if (playerValue > 21) {
        // Bust - direkt kaybetti, dealer kart çekmeye gerek yok
        setTimeout(() => {
          setGamePhase('result');
          setGameResult('lose');
          setWinAmount(0);
          refetchPoints();
          queryClient.invalidateQueries({ queryKey: ['/api/games/history'] });
        }, 1000);
      }
    },
  });

  const standMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/games/blackjack/stand', {});
      return await res.json();
    },
    onSuccess: (data) => {
      setGamePhase('dealer-turn');
      setShowDealerCard(true);
      
      // Dealer kartlarını sırayla göster
      setTimeout(() => {
        animateDealerTurn(data.dealerCards, data.result, data.winAmount);
      }, 500);
    },
  });

  const doubleMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/games/blackjack/double', {});
      return await res.json();
    },
    onSuccess: (data) => {
      setPlayerCards(data.playerCards);
      setGamePhase('dealer-turn');
      setShowDealerCard(true);
      setBetAmount(betAmount * 2);
      
      setTimeout(() => {
        animateDealerTurn(data.dealerCards, data.result, data.winAmount);
      }, 500);
    },
  });

  const animateDealerTurn = (finalDealerCards: PlayingCard[], result: string, won: number) => {
    let currentIndex = dealerCards.length;
    
    const interval = setInterval(() => {
      if (currentIndex < finalDealerCards.length) {
        setDealerCards(finalDealerCards.slice(0, currentIndex + 1));
        currentIndex++;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          finishGameWithResult(result, won);
        }, 1000);
      }
    }, 600);
  };

  const finishGame = () => {
    standMutation.mutate();
  };

  const finishGameWithResult = (result: string, won: number) => {
    setGameResult(result as any);
    setWinAmount(won);
    setGamePhase('result');
    refetchPoints();
    queryClient.invalidateQueries({ queryKey: ['/api/games/history'] });
  };

  const handleStand = () => {
    standMutation.mutate();
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation('/giris');
    }
  }, [isAuthenticated, setLocation]);

  const handleDeal = () => {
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

    dealMutation.mutate(betAmount);
  };

  const playerValue = calculateHandValue(playerCards);
  const dealerValue = calculateHandValue(showDealerCard ? dealerCards : dealerCards.slice(0, 1));
  const isBust = playerValue > 21;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-green-500 to-emerald-500 bg-clip-text text-transparent" data-testid="title-blackjack">
                Blackjack
              </h1>
              <p className="text-muted-foreground mt-2">21'e en yakın sen ol!</p>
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

          {/* Oyun Alanı */}
          <div className="grid gap-8 mb-8">
            {/* Dealer Area */}
            <Card className="bg-gradient-to-br from-card to-card/50">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Dealer</span>
                  <span className="text-2xl font-bold" data-testid="text-dealer-value">
                    {showDealerCard || gamePhase === 'betting' ? dealerValue : '?'}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 justify-center min-h-[140px]">
                  <AnimatePresence>
                    {dealerCards.map((card, idx) => (
                      <motion.div
                        key={`dealer-${idx}`}
                        initial={{ rotateY: 180, scale: 0 }}
                        animate={{ rotateY: 0, scale: 1 }}
                        transition={{ delay: idx * 0.2 }}
                        className="relative"
                      >
                        {!showDealerCard && idx === 1 ? (
                          <div className="w-24 h-36 bg-gradient-to-br from-primary to-primary/70 rounded-lg shadow-lg flex items-center justify-center">
                            <Spade className="h-12 w-12 text-white" />
                          </div>
                        ) : (
                          <div className="w-24 h-36 bg-white dark:bg-gray-100 rounded-lg shadow-lg flex flex-col items-center justify-center border-2 border-gray-300">
                            <span className={`text-4xl font-bold ${getSuitColor(card.suit)}`}>
                              {getCardDisplay(card)}
                            </span>
                            <span className={`text-3xl ${getSuitColor(card.suit)}`}>
                              {card.suit}
                            </span>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </CardContent>
            </Card>

            {/* Player Area */}
            <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-2 border-emerald-500/30">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Senin Elin</span>
                  <span className={`text-2xl font-bold ${isBust ? 'text-red-600' : ''}`} data-testid="text-player-value">
                    {playerValue}
                    {isBust && ' - BUST!'}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 justify-center min-h-[140px]">
                  <AnimatePresence>
                    {playerCards.map((card, idx) => (
                      <motion.div
                        key={`player-${idx}`}
                        initial={{ rotateY: 180, scale: 0, y: -50 }}
                        animate={{ rotateY: 0, scale: 1, y: 0 }}
                        transition={{ delay: idx * 0.2, type: 'spring' }}
                      >
                        <div className="w-24 h-36 bg-white dark:bg-gray-100 rounded-lg shadow-lg flex flex-col items-center justify-center border-2 border-gray-300">
                          <span className={`text-4xl font-bold ${getSuitColor(card.suit)}`}>
                            {getCardDisplay(card)}
                          </span>
                          <span className={`text-3xl ${getSuitColor(card.suit)}`}>
                            {card.suit}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </CardContent>
            </Card>
          </div>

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
                      max={settings?.maxBet || 2000}
                      data-testid="input-bet-amount"
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      Min: {settings?.minBet} - Max: {settings?.maxBet} Puan
                    </p>
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleDeal}
                    disabled={dealMutation.isPending}
                    data-testid="button-deal"
                  >
                    {dealMutation.isPending ? 'Dağıtılıyor...' : 'Kart Dağıt'}
                  </Button>
                </div>
              )}

              {gamePhase === 'playing' && !isBust && (
                <div className="grid grid-cols-3 gap-4">
                  <Button
                    onClick={() => hitMutation.mutate()}
                    disabled={hitMutation.isPending}
                    variant="default"
                    data-testid="button-hit"
                  >
                    <Hand className="h-4 w-4 mr-2" />
                    Çek
                  </Button>
                  <Button
                    onClick={handleStand}
                    disabled={standMutation.isPending}
                    variant="outline"
                    data-testid="button-stand"
                  >
                    Kal
                  </Button>
                  <Button
                    onClick={() => doubleMutation.mutate()}
                    disabled={!canDouble || doubleMutation.isPending || (userPoints || 0) < betAmount}
                    variant="secondary"
                    data-testid="button-double"
                  >
                    Double
                  </Button>
                </div>
              )}

              {gamePhase === 'dealer-turn' && (
                <div className="text-center py-4">
                  <p className="text-lg font-semibold">Dealer oynuyor...</p>
                </div>
              )}

              {gamePhase === 'result' && (
                <div className="space-y-4">
                  <div className="text-center py-6">
                    {gameResult === 'win' && (
                      <div className="space-y-2">
                        <TrendingUp className="h-16 w-16 text-green-600 mx-auto" />
                        <p className="text-2xl font-bold text-green-600">Kazandın!</p>
                        <p className="text-xl">+{winAmount.toLocaleString()} Puan</p>
                      </div>
                    )}
                    {gameResult === 'lose' && (
                      <div className="space-y-2">
                        <TrendingDown className="h-16 w-16 text-red-600 mx-auto" />
                        <p className="text-2xl font-bold text-red-600">Kaybettin</p>
                        <p className="text-xl">-{betAmount.toLocaleString()} Puan</p>
                      </div>
                    )}
                    {gameResult === 'push' && (
                      <div className="space-y-2">
                        <Coins className="h-16 w-16 text-yellow-600 mx-auto" />
                        <p className="text-2xl font-bold text-yellow-600">Berabere!</p>
                        <p className="text-xl">Bahis iade edildi</p>
                      </div>
                    )}
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setGamePhase('betting');
                      setPlayerCards([]);
                      setDealerCards([]);
                      setGameResult(null);
                      setShowDealerCard(false);
                    }}
                    data-testid="button-new-game"
                  >
                    Yeni El
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Kurallar */}
          <Card className="mt-8 bg-card/50">
            <CardHeader>
              <CardTitle>Blackjack Kuralları</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>• Hedef 21'e ulaşmak veya en yakın olmak</p>
              <p>• As 1 veya 11, J/Q/K 10 değerindedir</p>
              <p>• <strong>Çek:</strong> Yeni kart al</p>
              <p>• <strong>Kal:</strong> Kartlarını tut, dealer oynasın</p>
              <p>• <strong>Double:</strong> Bahsi 2x yap, 1 kart çek</p>
              <p>• Dealer 17'ye kadar çeker</p>
              <p>• 21'i geçersen kaybedersin</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
