import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trophy, Medal, Award } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import PublicHeader from "@/components/public/Header";

export default function Leaderboard() {
  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
    }
  }, []);

  const { data: leaderboard, isLoading } = useQuery<Array<{ username: string; points: number }>>({
    queryKey: ['/api/leaderboard'],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20">
        <PublicHeader />
        <div className="container mx-auto px-4 py-12">
          <div className="flex justify-center items-center min-h-[400px]">
            <div className="text-lg text-muted-foreground">Yükleniyor...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20">
      <PublicHeader />
      
      <div className="container mx-auto px-4 py-12">
        {/* Page Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
              <Trophy className="h-10 w-10 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold mb-3">Puan Sıralaması</h1>
          <p className="text-lg text-muted-foreground">En çok puan toplayan ilk 10 kullanıcı</p>
        </div>

        {/* Leaderboard */}
        <div className="max-w-3xl mx-auto space-y-3">
          {leaderboard?.map((user, index) => {
            const isTop3 = index < 3;
            const rank = index + 1;
            
            let icon;
            let iconColor;
            if (rank === 1) {
              icon = <Trophy className="h-6 w-6" />;
              iconColor = "text-yellow-500";
            } else if (rank === 2) {
              icon = <Medal className="h-6 w-6" />;
              iconColor = "text-gray-400";
            } else if (rank === 3) {
              icon = <Award className="h-6 w-6" />;
              iconColor = "text-amber-600";
            }

            return (
              <Card 
                key={index} 
                className={`${isTop3 ? 'border-primary/30 bg-primary/5' : ''}`}
                style={{ borderRadius: '32px' }}
                data-testid={`leaderboard-rank-${rank}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between gap-4">
                    {/* Rank & Icon */}
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`w-12 h-12 rounded-full ${isTop3 ? 'bg-primary/10' : 'bg-muted'} flex items-center justify-center flex-shrink-0`}>
                        {isTop3 ? (
                          <span className={iconColor}>{icon}</span>
                        ) : (
                          <span className="text-lg font-bold text-muted-foreground">#{rank}</span>
                        )}
                      </div>
                      
                      {/* Username */}
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold ${isTop3 ? 'text-lg' : 'text-base'} truncate`} data-testid={`text-username-${rank}`}>
                          {user.username || 'Anonim'}
                        </p>
                        {isTop3 && (
                          <p className="text-sm text-muted-foreground">
                            {rank === 1 ? '🥇 Birinci' : rank === 2 ? '🥈 İkinci' : '🥉 Üçüncü'}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Points */}
                    <div className="text-right flex-shrink-0">
                      <p className={`font-bold ${isTop3 ? 'text-2xl' : 'text-xl'} text-primary`} data-testid={`text-points-${rank}`}>
                        {user.points.toLocaleString('tr-TR')}
                      </p>
                      <p className="text-sm text-muted-foreground">puan</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {(!leaderboard || leaderboard.length === 0) && (
            <Card style={{ borderRadius: '32px' }}>
              <CardContent className="p-12 text-center">
                <Trophy className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg text-muted-foreground">Henüz lider yok</p>
                <p className="text-sm text-muted-foreground mt-2">İlk lider siz olun!</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
