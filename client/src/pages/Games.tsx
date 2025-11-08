import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/public/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dices, Bomb, Spade, Plane, Coins, Lock, Disc3 } from 'lucide-react';
import { motion } from 'framer-motion';

interface GameSetting {
  id: number;
  gameType: string;
  gameName: string;
  rtpPercentage: number;
  minBet: number;
  maxBet: number;
  isActive: boolean;
}

const gameDetails: Record<string, { icon: typeof Dices; description: string; color: string }> = {
  dice: {
    icon: Dices,
    description: 'Zar at, tek ya da çift tahmin et. Doğru tahminde 2x kazanç!',
    color: 'from-blue-500 to-cyan-500',
  },
  mines: {
    icon: Bomb,
    description: 'Mayınları bul, güvenli kareleri aç! Her kare kazancını artırır.',
    color: 'from-orange-500 to-red-500',
  },
  blackjack: {
    icon: Spade,
    description: 'Klasik kart oyunu. Hedefe en yakın sen ol ve kazan!',
    color: 'from-green-500 to-emerald-500',
  },
  aviator: {
    icon: Plane,
    description: 'Uçağın düşmeden önce parayı topla! Heyecan dolu kazançlar.',
    color: 'from-purple-500 to-pink-500',
  },
  wheel: {
    icon: Disc3,
    description: 'Çarkı çevir ve kazancını katlayacak bölümü bul!',
    color: 'from-yellow-500 to-orange-500',
  },
};

export default function Games() {
  const { isAuthenticated, user } = useAuth();

  const { data: settings, isLoading } = useQuery<GameSetting[]>({
    queryKey: ['/api/games/settings'],
  });

  const { data: userPoints } = useQuery<number>({
    queryKey: ['/api/user/points'],
    enabled: isAuthenticated,
  });

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: 'spring',
        stiffness: 100,
      },
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <motion.h1
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent"
            data-testid="title-games"
          >
            Oyun Lobisi
          </motion.h1>
          <motion.p
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-lg text-muted-foreground mb-6"
          >
            Heyecan dolu oyunlarımızı keşfedin ve puanlarınızı katlayın!
          </motion.p>

          {isAuthenticated && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="inline-flex items-center gap-2 bg-primary/10 px-6 py-3 rounded-full"
            >
              <Coins className="h-5 w-5 text-primary" />
              <span className="text-lg font-bold" data-testid="text-user-points">
                {userPoints !== undefined ? userPoints.toLocaleString() : '...'} Puan
              </span>
            </motion.div>
          )}

          {!isAuthenticated && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="flex items-center justify-center gap-3"
            >
              <Lock className="h-5 w-5 text-muted-foreground" />
              <span className="text-muted-foreground">
                Oyunlara erişmek için{' '}
                <Link href="/giris">
                  <span className="text-primary hover:underline cursor-pointer font-semibold" data-testid="link-login-from-games">
                    giriş yapın
                  </span>
                </Link>
              </span>
            </motion.div>
          )}
        </div>

        {/* Games Grid */}
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-80" />
            ))}
          </div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid gap-6 md:grid-cols-2 lg:grid-cols-4"
          >
            {settings?.map((game) => {
              const details = gameDetails[game.gameType];
              if (!details) return null;

              const Icon = details.icon;
              const isLocked = !isAuthenticated || !game.isActive;

              return (
                <motion.div key={game.id} variants={itemVariants}>
                  <Card
                    className={`h-full hover-elevate active-elevate-2 transition-all ${
                      isLocked ? 'opacity-60' : ''
                    }`}
                    data-testid={`card-game-${game.gameType}`}
                  >
                    <CardHeader>
                      <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${details.color} flex items-center justify-center mb-4 mx-auto`}>
                        <Icon className="h-8 w-8 text-white" />
                      </div>
                      <CardTitle className="text-center" data-testid={`text-game-title-${game.gameType}`}>
                        {game.gameName}
                      </CardTitle>
                      <CardDescription className="text-center min-h-[3rem]">
                        {details.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Min Bahis:</span>
                        <span className="font-semibold">{game.minBet} Puan</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Max Bahis:</span>
                        <span className="font-semibold">{game.maxBet} Puan</span>
                      </div>

                      {isLocked ? (
                        <Button
                          variant="outline"
                          className="w-full"
                          disabled
                          data-testid={`button-game-locked-${game.gameType}`}
                        >
                          <Lock className="h-4 w-4 mr-2" />
                          {!isAuthenticated ? 'Giriş Gerekli' : 'Bakımda'}
                        </Button>
                      ) : (
                        <Link href={`/oyunlar/${game.gameType}`}>
                          <Button className="w-full" data-testid={`button-play-${game.gameType}`}>
                            Oyna
                          </Button>
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Info Section */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Card className="bg-card/50 backdrop-blur">
            <CardHeader>
              <CardTitle>Nasıl Oynanır?</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground space-y-2">
              <p>• Her oyunda minimum ve maksimum bahis limitleri vardır</p>
              <p>• Kazandığınız puanlar anında hesabınıza eklenir</p>
              <p>• Puanlarınızı Market bölümünden ödüllerle değiştirebilirsiniz</p>
            </CardContent>
          </Card>
        </motion.div>
      </main>

      <footer className="bg-card border-t border-border py-8 mt-16">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center">
            <p className="text-sm text-muted-foreground text-center">
              © {new Date().getFullYear()} Tüm hakları saklıdır.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
