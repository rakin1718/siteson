import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Header from "@/components/public/Header";
import TopMarqueeBanners from "@/components/public/TopMarqueeBanners";
import CompaniesMarquee from "@/components/public/CompaniesMarquee";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Gift, Coins, ShoppingCart } from "lucide-react";
import type { Reward } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";

export default function Market() {
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
    }
  }, []);

  const { data: rewards = [], isLoading } = useQuery<Reward[]>({
    queryKey: ['/api/rewards/active'],
  });

  const { data: userRewards = [] } = useQuery<any[]>({
    queryKey: ['/api/user-rewards'],
    enabled: isAuthenticated,
  });

  const purchaseMutation = useMutation({
    mutationFn: async (rewardId: number) => 
      await apiRequest('POST', '/api/user-rewards/purchase', { rewardId }),
    onSuccess: () => {
      toast({ 
        title: "Başarılı!", 
        description: "Ödülünüz başarıyla satın alındı!" 
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user-rewards'] });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Hata", 
        description: error.message, 
        variant: "destructive" 
      });
    },
  });

  const handlePurchase = (reward: Reward) => {
    if (!isAuthenticated) {
      toast({
        title: "Giriş Gerekli",
        description: "Ödül satın almak için giriş yapmalısınız",
        variant: "destructive",
      });
      setLocation("/giris");
      return;
    }

    if (!user?.points || user.points < reward.pointsCost) {
      toast({
        title: "Yetersiz Puan",
        description: `Bu ödül için ${reward.pointsCost} puan gerekiyor`,
        variant: "destructive",
      });
      return;
    }

    if (confirm(`${reward.title} ödülünü ${reward.pointsCost} puan karşılığında satın almak istiyor musunuz?`)) {
      purchaseMutation.mutate(reward.id);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <TopMarqueeBanners />
      <CompaniesMarquee />
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl md:text-4xl font-bold flex items-center gap-2 md:gap-3">
                <Gift className="h-6 w-6 md:h-10 md:w-10 text-primary" />
                Puan Marketi
              </h1>
              <p className="text-sm md:text-base text-muted-foreground mt-2">
                Puanlarınızı kullanarak ödüller kazanın
              </p>
            </div>
            {isAuthenticated && user && (
              <Card className="w-full md:min-w-[200px] md:w-auto">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Coins className="h-6 w-6 text-yellow-500" />
                    <div>
                      <p className="text-xs text-muted-foreground">Toplam Puanınız</p>
                      <p className="text-2xl font-bold" data-testid="text-user-points">
                        {user.points || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-[400px] animate-pulse">
                <div className="h-48 bg-muted" />
                <CardContent className="space-y-2 p-6">
                  <div className="h-6 bg-muted rounded" />
                  <div className="h-4 bg-muted rounded w-3/4" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : rewards.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Gift className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Henüz Ödül Yok</h3>
              <p className="text-muted-foreground">
                Yakında harika ödüllerle karşınızda olacağız!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rewards.map((reward) => {
              const canAfford = user?.points && user.points >= reward.pointsCost;
              const outOfStock = reward.stock !== null && reward.stock <= 0;

              return (
                <Card
                  key={reward.id}
                  className="overflow-hidden hover-elevate transition-all"
                  data-testid={`card-reward-${reward.id}`}
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={reward.imageUrl}
                      alt={reward.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2">
                      <Badge 
                        variant={outOfStock ? "destructive" : "default"}
                        className="bg-black/70 backdrop-blur-sm"
                      >
                        {outOfStock ? "Tükendi" : reward.stock ? `Stok: ${reward.stock}` : "Sınırsız"}
                      </Badge>
                    </div>
                  </div>

                  <CardHeader>
                    <CardTitle className="line-clamp-2">{reward.title}</CardTitle>
                  </CardHeader>

                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {reward.description}
                    </p>
                  </CardContent>

                  <CardFooter className="flex items-center justify-between border-t pt-4">
                    <div className="flex items-center gap-2">
                      <Coins className="h-5 w-5 text-yellow-500" />
                      <span className="text-xl font-bold">{reward.pointsCost}</span>
                      <span className="text-sm text-muted-foreground">puan</span>
                    </div>
                    <Button
                      onClick={() => handlePurchase(reward)}
                      disabled={!canAfford || outOfStock || purchaseMutation.isPending}
                      data-testid={`button-purchase-reward-${reward.id}`}
                    >
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      {outOfStock ? "Tükendi" : "Satın Al"}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}

        {isAuthenticated && userRewards.length > 0 && (
          <div className="mt-8 md:mt-12">
            <h2 className="text-xl md:text-2xl font-bold mb-4">Aldığınız Ödüller</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {userRewards.map((purchase: any) => (
                <Card key={purchase.id} data-testid={`card-user-reward-${purchase.id}`}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">{purchase.rewardTitle}</CardTitle>
                  </CardHeader>
                  <CardContent className="pb-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Harcanan Puan:</span>
                      <span className="font-semibold">{purchase.pointsSpent}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-muted-foreground">Tarih:</span>
                      <span className="text-xs">
                        {new Date(purchase.purchasedAt).toLocaleDateString('tr-TR')}
                      </span>
                    </div>
                    <div className="mt-2">
                      <Badge variant={
                        purchase.status === 'claimed' ? 'default' : 
                        purchase.status === 'delivered' ? 'default' : 'secondary'
                      }>
                        {purchase.status === 'claimed' && 'Alındı'}
                        {purchase.status === 'delivered' && 'Teslim Edildi'}
                        {purchase.status === 'pending' && 'Beklemede'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
