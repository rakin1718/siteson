import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Calendar,
  Clock,
  ArrowLeft,
  Send,
  AlertCircle,
  CheckCircle2,
  Users,
} from "lucide-react";
import { format, isPast, isFuture } from "date-fns";
import { tr } from "date-fns/locale";
import Header from "@/components/public/Header";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";

type Event = {
  id: number;
  title: string;
  description: string;
  photoUrl: string | null;
  startDate: string;
  endDate: string;
  isActive: boolean;
  requiresTelegramVerification: boolean;
  participationCount: number;
};

type UserWithVerification = {
  id: string;
  email: string;
  username: string | null;
  telegramVerified: boolean;
};

export default function EventDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const authUser = useAuth();
  const [user, setUser] = useState<UserWithVerification | null>(null);
  const [message, setMessage] = useState("");

  // Fetch user with verification status
  const { data: userData } = useQuery<any>({
    queryKey: ["/api/auth/user"],
    enabled: !!authUser.user,
  });

  useEffect(() => {
    if (userData) {
      setUser({
        id: userData.id,
        email: userData.email,
        username: userData.username,
        telegramVerified: userData.telegramVerified || false,
      });
    }
  }, [userData]);

  const { data: event, isLoading } = useQuery<Event>({
    queryKey: ["/api/events", id],
  });

  const { data: userHasParticipated } = useQuery<{ participated: boolean }>({
    queryKey: ["/api/events", id, "participation-status"],
    enabled: !!user && !!authUser.isAuthenticated,
  });

  const participateMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch(`/api/events/${id}/participate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Katılım başarısız");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/events", id, "participation-status"] });
      setMessage("");
      toast({
        title: "Başarılı!",
        description: "Etkinliğe katıldınız",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Katılım sırasında bir hata oluştu",
        variant: "destructive",
      });
    },
  });

  const handleParticipate = () => {
    if (!user) {
      toast({
        title: "Giriş Yapın",
        description: "Etkinliğe katılmak için giriş yapmalısınız",
        variant: "destructive",
      });
      setLocation("/giris");
      return;
    }

    if (event?.requiresTelegramVerification && !user.telegramVerified) {
      toast({
        title: "Telegram Doğrulama Gerekli",
        description: "Bu etkinliğe katılmak için Telegram doğrulaması yapmalısınız",
        variant: "destructive",
      });
      setLocation("/profil");
      return;
    }

    participateMutation.mutate(message);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <div className="text-center py-12 text-muted-foreground">Yükleniyor...</div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <div className="text-center py-12 text-muted-foreground">Etkinlik bulunamadı</div>
        </div>
      </div>
    );
  }

  const now = new Date();
  const isUpcoming = event.startDate ? isFuture(new Date(event.startDate)) : false;
  const isOngoing = (!event.startDate || !isFuture(new Date(event.startDate))) && (!event.endDate || !isPast(new Date(event.endDate)));
  const isPastEvent = event.endDate ? isPast(new Date(event.endDate)) : false;
  const canParticipate = isOngoing && !userHasParticipated?.participated;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-6 md:py-12 max-w-4xl space-y-6">
        <Button
          variant="ghost"
          onClick={() => setLocation("/etkinlikler")}
          data-testid="button-back-to-events"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Etkinliklere Dön
        </Button>

        <Card className="overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 p-6 md:p-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <CardTitle className="text-2xl md:text-4xl">{event.title}</CardTitle>
                {isUpcoming && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                    Yakında
                  </span>
                )}
                {isOngoing && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                    Devam Ediyor
                  </span>
                )}
                {isPastEvent && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    Sona Erdi
                  </span>
                )}
              </div>
              <div className="flex flex-col md:flex-row gap-4 md:gap-8 text-sm md:text-base">
                {event.endDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    <span>
                      Bitiş: {format(new Date(event.endDate), "dd MMMM yyyy, HH:mm", { locale: tr })}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  <span>{event.participationCount || 0} Katılımcı</span>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 md:p-8 space-y-6">
            {event.photoUrl && (
              <div className="w-full h-64 md:h-80 rounded-lg overflow-hidden bg-muted">
                <img
                  src={event.photoUrl}
                  alt={event.title}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            
            <div>
              <h3 className="text-lg md:text-xl font-semibold mb-3">Etkinlik Detayları</h3>
              <p className="text-sm md:text-base text-muted-foreground whitespace-pre-wrap">
                {event.description}
              </p>
            </div>

            {event.requiresTelegramVerification && (
              <Alert className="border-blue-500/30 bg-blue-50 dark:bg-blue-950/20">
                <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertDescription className="text-sm md:text-base text-blue-700 dark:text-blue-300">
                  Bu etkinliğe katılmak için Telegram doğrulaması gereklidir
                </AlertDescription>
              </Alert>
            )}

            {userHasParticipated?.participated && (
              <Alert className="border-green-500/30 bg-green-50 dark:bg-green-950/20">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription className="text-sm md:text-base text-green-700 dark:text-green-300">
                  Bu etkinliğe zaten katıldınız
                </AlertDescription>
              </Alert>
            )}

            {canParticipate && (
              <div className="space-y-4 p-4 md:p-6 bg-muted rounded-lg">
                <h3 className="text-lg font-semibold">Etkinliğe Katıl</h3>
                {!user && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-sm md:text-base">
                      Etkinliğe katılmak için{" "}
                      <button
                        className="underline text-primary hover:text-primary/80"
                        onClick={() => setLocation("/giris")}
                      >
                        giriş yapın
                      </button>
                    </AlertDescription>
                  </Alert>
                )}
                {user && event.requiresTelegramVerification && !user.telegramVerified && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-sm md:text-base">
                      Bu etkinliğe katılmak için Telegram doğrulaması gereklidir.{" "}
                      <button
                        className="underline text-white hover:opacity-80"
                        onClick={() => setLocation("/profil")}
                      >
                        Profilinizden doğrulayın
                      </button>
                    </AlertDescription>
                  </Alert>
                )}
                {user && (!event.requiresTelegramVerification || user.telegramVerified) && (
                  <>
                    <div>
                      <Label htmlFor="message" className="text-sm md:text-base">
                        Kullanıcı Adı veya ID
                      </Label>
                      <Textarea
                        id="message"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Kullanıcı adınızı veya ID numaranızı girin..."
                        rows={4}
                        className="mt-2"
                        data-testid="input-participation-message"
                      />
                    </div>
                    <Button
                      onClick={handleParticipate}
                      disabled={participateMutation.isPending}
                      className="w-full"
                      data-testid="button-participate"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      {participateMutation.isPending ? "Gönderiliyor..." : "Katıl"}
                    </Button>
                  </>
                )}
              </div>
            )}

            {isPastEvent && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm md:text-base">
                  Bu etkinlik sona ermiştir
                </AlertDescription>
              </Alert>
            )}

            {isUpcoming && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm md:text-base">
                  Bu etkinlik henüz başlamamıştır
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
