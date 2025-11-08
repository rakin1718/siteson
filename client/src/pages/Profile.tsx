import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import Header from "@/components/public/Header";
import TopMarqueeBanners from "@/components/public/TopMarqueeBanners";
import CompaniesMarquee from "@/components/public/CompaniesMarquee";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { User, Radio, Coins, Gift, Ticket, CheckCircle2, Clock, XCircle, Copy } from "lucide-react";
import { FaTelegram, FaYoutube, FaInstagram } from "react-icons/fa";
import { useAuth } from "@/hooks/useAuth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { TicketApplication, SocialVerification } from "@shared/schema";

export default function Profile() {
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
    }
  }, []);
  const [streamUrl, setStreamUrl] = useState(user?.streamUrl || "");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [instagramUsername, setInstagramUsername] = useState("");
  const [telegramBotLink, setTelegramBotLink] = useState<string | null>(null);
  const [telegramVerificationCode, setTelegramVerificationCode] = useState<string | null>(null);

  const { data: tickets } = useQuery<any[]>({
    queryKey: ['/api/ticket-applications'],
    enabled: !!user,
  });

  const { data: myTicketNumbers } = useQuery<any[]>({
    queryKey: ['/api/ticket-numbers'],
    enabled: !!user,
  });

  const { data: verifications, isLoading: verificationsLoading } = useQuery<SocialVerification[]>({
    queryKey: ['/api/social-verifications'],
    enabled: !!user,
  });

  const updateStreamMutation = useMutation({
    mutationFn: async (streamUrl: string) => 
      await apiRequest('POST', '/api/user/update-stream', { streamUrl }),
    onSuccess: (data: any) => {
      const pointsEarned = data.pointsEarned || 0;
      const message = pointsEarned > 0
        ? `Stream URL güncellendi! Yayın doğrulaması başarılı, ${pointsEarned} puan kazandınız!`
        : "Stream URL başarıyla güncellendi";
      toast({
        title: "Başarılı!",
        description: message,
        duration: pointsEarned > 0 ? 6000 : 3000,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const initTelegramMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/social-verifications/telegram/init', {});
      return await res.json();
    },
    onSuccess: (data: any) => {
      console.log('Telegram init response:', data);
      
      if (!data.botLink) {
        toast({
          title: "Hata",
          description: "Bot bağlantısı alınamadı. Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }
      
      setTelegramBotLink(data.botLink);
      setTelegramVerificationCode(data.verificationCode);
      
      console.log('State set:', { botLink: data.botLink, code: data.verificationCode });
      
      toast({
        title: "Doğrulama Kodu Hazır!",
        description: `Şimdi "Bot'a Git" butonuna tıklayın ve kodu gönderin: ${data.verificationCode}`,
        duration: 8000,
      });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const verifyTelegramMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/social-verifications/telegram/verify', {});
      return await res.json();
    },
    onSuccess: (data: any) => {
      if (data.success) {
        toast({
          title: "Başarılı!",
          description: `Telegram hesabınız doğrulandı! ${data.pointsEarned} puan kazandınız!`,
        });
        setTelegramBotLink(null);
        setTelegramVerificationCode(null);
        queryClient.invalidateQueries({ queryKey: ['/api/social-verifications'] });
        queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      } else {
        toast({
          title: "Bekleyin",
          description: data.message,
          variant: "default",
        });
      }
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const verifyManualMutation = useMutation({
    mutationFn: async ({ platform, platformUsername }: { platform: string; platformUsername: string }) =>
      await apiRequest('POST', '/api/social-verifications/manual', { platform, platformUsername }),
    onSuccess: (data: any) => {
      toast({
        title: "Başvuru Alındı",
        description: data.message || "Doğrulama başvurunuz admin onayı bekliyor",
      });
      setYoutubeUrl("");
      setInstagramUsername("");
      queryClient.invalidateQueries({ queryKey: ['/api/social-verifications'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateStreamMutation.mutate(streamUrl);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="py-12 text-center">
            <User className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">Giriş Gerekli</h3>
            <p className="text-muted-foreground">
              Profilinizi görüntülemek için giriş yapmalısınız
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <TopMarqueeBanners />
      <CompaniesMarquee />
      
      <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-4xl font-bold flex items-center gap-2 md:gap-3">
            <User className="h-6 w-6 md:h-10 md:w-10 text-primary" />
            Profilim
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mt-2">
            Hesap bilgilerinizi ve puanlarınızı yönetin
          </p>
        </div>


        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-yellow-500" />
                Puan Bilgisi
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-6">
                <p className="text-5xl font-bold text-primary" data-testid="text-profile-points">
                  {user.points || 0}
                </p>
                <p className="text-muted-foreground mt-2">Toplam Puanınız</p>
              </div>
              <div className="pt-4 border-t">
                <Button 
                  className="w-full" 
                  onClick={() => window.location.href = '/market'}
                  data-testid="button-go-to-market"
                >
                  <Gift className="h-4 w-4 mr-2" />
                  Markete Git
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Hesap Bilgileri
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Email</Label>
                <p className="font-medium" data-testid="text-profile-email">{user.email}</p>
              </div>
              {user.firstName && (
                <div>
                  <Label className="text-xs text-muted-foreground">Ad</Label>
                  <p className="font-medium">{user.firstName}</p>
                </div>
              )}
              {user.lastName && (
                <div>
                  <Label className="text-xs text-muted-foreground">Soyad</Label>
                  <p className="font-medium">{user.lastName}</p>
                </div>
              )}
              {user.phone && (
                <div>
                  <Label className="text-xs text-muted-foreground">Telefon</Label>
                  <p className="font-medium">{user.phone}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sosyal Medya Doğrulama Kartları */}
        <div className="grid md:grid-cols-3 gap-6 mt-6">
          {/* Telegram Doğrulama Kartı - Bot yönlendirmeli */}
          <TelegramVerificationCard
            verification={verifications?.find(v => v.platform === 'telegram')}
            isInitLoading={initTelegramMutation.isPending}
            isVerifyLoading={verifyTelegramMutation.isPending}
            botLink={telegramBotLink}
            verificationCode={telegramVerificationCode}
            onInit={() => initTelegramMutation.mutate()}
            onVerify={() => verifyTelegramMutation.mutate()}
            toast={toast}
          />
          
          <SocialVerificationCard
            platform="youtube"
            icon={<FaYoutube className="h-8 w-8" />}
            color="bg-red-600"
            title="YouTube"
            verification={verifications?.find(v => v.platform === 'youtube')}
            isLoading={verifyManualMutation.isPending}
            onVerify={(url) => verifyManualMutation.mutate({ platform: 'youtube', platformUsername: url })}
            placeholder="YouTube kanal linkiniz"
            inputValue={youtubeUrl}
            onInputChange={setYoutubeUrl}
          />
          
          <SocialVerificationCard
            platform="instagram"
            icon={<FaInstagram className="h-8 w-8" />}
            color="bg-pink-600"
            title="Instagram"
            verification={verifications?.find(v => v.platform === 'instagram')}
            isLoading={verifyManualMutation.isPending}
            onVerify={(username) => verifyManualMutation.mutate({ platform: 'instagram', platformUsername: username })}
            placeholder="Instagram kullanıcı adınız (@ olmadan)"
            inputValue={instagramUsername}
            onInputChange={setInstagramUsername}
          />
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-primary" />
              Biletlerim
            </CardTitle>
            <CardDescription>
              Başvurduğunuz biletlerin durumunu takip edin
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!tickets || tickets.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Ticket className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Henüz bilet başvurunuz yok</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => window.location.href = '/bilet-sistemi'}
                  data-testid="button-go-to-tickets"
                >
                  Bilet Başvurusu Yap
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.map((ticket) => (
                  <Card key={ticket.id} className="border-2">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium" data-testid={`text-application-${ticket.id}`}>
                            Başvuru #{ticket.id}
                          </span>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            ticket.status === 'approved'
                              ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-100'
                              : ticket.status === 'rejected'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-100'
                              : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-100'
                          }`}
                          data-testid={`status-ticket-${ticket.id}`}
                        >
                          {ticket.status === 'approved' ? 'Onaylandı' : ticket.status === 'rejected' ? 'Reddedildi' : 'Beklemede'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <Label className="text-xs text-muted-foreground">Yatırım Tutarı</Label>
                          <p className="font-semibold">{ticket.investmentAmount}₺</p>
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">Bilet Sayısı</Label>
                          <p className="font-semibold">{ticket.ticketCount} adet</p>
                        </div>
                      </div>
                      {ticket.adminNote && (
                        <Alert className="mt-3">
                          <AlertDescription className="text-xs">
                            <strong>Admin Notu:</strong> {ticket.adminNote}
                          </AlertDescription>
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-primary" />
              Bilet Numaralarım
            </CardTitle>
            <CardDescription>
              Onaylanmış biletlerinizin numaraları
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!myTicketNumbers || myTicketNumbers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Ticket className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Henüz onaylanmış biletiniz yok</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {myTicketNumbers.map((tn: any) => (
                  <div
                    key={tn.id}
                    className="px-4 py-3 bg-primary/10 rounded-3xl text-center"
                    data-testid={`ticket-number-${tn.id}`}
                  >
                    <div className="font-mono text-lg font-bold text-primary">
                      {tn.ticketNumber}
                    </div>
                    {tn.ticketApplication?.ticketCompany && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {tn.ticketApplication.ticketCompany.name}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-primary" />
              Yayın Doğrulama
            </CardTitle>
            <CardDescription>
              Yayın linkinizi güncelleyin ve puan kazanın
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Alert>
                <Radio className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  Aktif yayıncıysanız yayın linkinizi girin. Admin tarafından tanımlanan link ile eşleşirse otomatik puan kazanırsınız!
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="streamUrl">Yayın Linki</Label>
                <Input
                  id="streamUrl"
                  type="url"
                  placeholder="https://twitch.tv/yourname veya YouTube linkiniz"
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  data-testid="input-profile-stream-url"
                />
                {user.streamUrl && (
                  <p className="text-xs text-muted-foreground">
                    Mevcut link: {user.streamUrl}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={updateStreamMutation.isPending}
                data-testid="button-update-stream"
              >
                {updateStreamMutation.isPending ? "Güncelleniyor..." : "Linki Güncelle"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Social Verification Card Component
interface SocialVerificationCardProps {
  platform: string;
  icon: React.ReactNode;
  color: string;
  title: string;
  verification: SocialVerification | undefined;
  isLoading: boolean;
  onVerify: (value: string) => void;
  placeholder: string;
  inputValue: string;
  onInputChange: (value: string) => void;
}

function SocialVerificationCard({
  platform,
  icon,
  color,
  title,
  verification,
  isLoading,
  onVerify,
  placeholder,
  inputValue,
  onInputChange,
}: SocialVerificationCardProps) {
  const getStatusIcon = () => {
    if (!verification) return null;
    if (verification.status === 'approved') return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    if (verification.status === 'pending') return <Clock className="h-5 w-5 text-yellow-500" />;
    if (verification.status === 'rejected') return <XCircle className="h-5 w-5 text-red-500" />;
  };

  const getStatusText = () => {
    if (!verification) return 'Henüz doğrulanmadı';
    if (verification.status === 'approved') return `Doğrulandı (+${verification.points} puan)`;
    if (verification.status === 'pending') return 'Admin onayı bekleniyor';
    if (verification.status === 'rejected') return 'Reddedildi';
  };

  return (
    <Card style={{ borderRadius: '32px' }} className="overflow-hidden">
      <div className={`${color} text-white p-4 flex items-center justify-center gap-3`}>
        {icon}
        <h3 className="font-bold text-lg">{title}</h3>
      </div>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          {getStatusIcon()}
          <span className={`text-sm font-medium ${
            verification?.status === 'approved' ? 'text-green-600' : 
            verification?.status === 'pending' ? 'text-yellow-600' : 
            verification?.status === 'rejected' ? 'text-red-600' : 
            'text-muted-foreground'
          }`}>
            {getStatusText()}
          </span>
        </div>

        {verification?.status === 'rejected' && verification.rejectionReason && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription className="text-xs">
              <strong>Red Nedeni:</strong> {verification.rejectionReason}
            </AlertDescription>
          </Alert>
        )}

        {!verification || verification.status === 'rejected' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (inputValue.trim()) {
                onVerify(inputValue.trim());
              }
            }}
            className="space-y-3"
          >
            <Input
              placeholder={placeholder}
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              disabled={isLoading}
              data-testid={`input-${platform}`}
            />
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading || !inputValue.trim()}
              data-testid={`button-verify-${platform}`}
            >
              {isLoading ? 'Doğrulanıyor...' : 'Doğrula'}
            </Button>
          </form>
        ) : verification.status === 'approved' ? (
          <div className="text-center p-4 bg-green-50 dark:bg-green-950 rounded-lg">
            <p className="text-sm text-muted-foreground">@{verification.platformUsername}</p>
          </div>
        ) : (
          <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
            <p className="text-sm text-muted-foreground">@{verification.platformUsername}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Telegram Verification Card Component (Bot yönlendirmeli)
interface TelegramVerificationCardProps {
  verification: SocialVerification | undefined;
  isInitLoading: boolean;
  isVerifyLoading: boolean;
  botLink: string | null;
  verificationCode: string | null;
  onInit: () => void;
  onVerify: () => void;
  toast: any;
}

function TelegramVerificationCard({
  verification,
  isInitLoading,
  isVerifyLoading,
  botLink,
  verificationCode,
  onInit,
  onVerify,
  toast,
}: TelegramVerificationCardProps) {
  const getStatusIcon = () => {
    if (!verification) return null;
    if (verification.status === 'approved') return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    if (verification.status === 'pending') return <Clock className="h-5 w-5 text-yellow-500" />;
    if (verification.status === 'rejected') return <XCircle className="h-5 w-5 text-red-500" />;
  };

  const getStatusText = () => {
    if (!verification) return 'Henüz doğrulanmadı';
    if (verification.status === 'approved') return verification.platformUsername 
      ? `@${verification.platformUsername}` 
      : `Doğrulandı (+${verification.points} puan)`;
    if (verification.status === 'pending') return 'Bot doğrulaması bekleniyor';
    if (verification.status === 'rejected') return 'Reddedildi';
  };

  return (
    <Card style={{ borderRadius: '32px' }} className="overflow-hidden">
      <div className="bg-blue-500 text-white p-4 flex items-center justify-center gap-3">
        <FaTelegram className="h-8 w-8" />
        <h3 className="font-bold text-lg">Telegram</h3>
      </div>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          {getStatusIcon()}
          <span className={`text-sm font-medium ${
            verification?.status === 'approved' ? 'text-green-600' : 
            verification?.status === 'pending' ? 'text-yellow-600' : 
            verification?.status === 'rejected' ? 'text-red-600' : 
            'text-muted-foreground'
          }`}>
            {getStatusText()}
          </span>
        </div>

        {verification?.status === 'rejected' && verification.rejectionReason && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription className="text-xs">
              <strong>Red Nedeni:</strong> {verification.rejectionReason}
            </AlertDescription>
          </Alert>
        )}

        {verification?.status === 'approved' ? (
          <div className="text-center p-4 bg-green-50 dark:bg-green-950 rounded-lg">
            <p className="text-sm text-muted-foreground">{verification.platformUsername}</p>
          </div>
        ) : !botLink ? (
          <div className="space-y-3">
            <Alert>
              <FaTelegram className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Telegram bot'umuza mesaj göndererek doğrulama yapın. Grubumuzda iseniz otomatik onaylanırsınız!
              </AlertDescription>
            </Alert>
            <Button 
              className="w-full" 
              onClick={onInit}
              disabled={isInitLoading}
              data-testid="button-init-telegram"
            >
              {isInitLoading ? 'Hazırlanıyor...' : '@ozisite_bot ile Doğrula'}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <Alert>
              <AlertDescription className="text-xs leading-relaxed">
                <strong>Adım 1:</strong> Kodu kopyalayın<br />
                <strong>Adım 2:</strong> "Bot'a Git" butonuna tıklayın<br />
                <strong>Adım 3:</strong> Bot'a <code>{verificationCode}</code> kodunu gönderin (bot yanıt verecek!)<br />
                <strong>Adım 4:</strong> "Doğrulamayı Kontrol Et" butonuna tıklayın
              </AlertDescription>
            </Alert>
            
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-2 text-center">Doğrulama Kodu:</p>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={verificationCode || ''}
                  readOnly
                  className="flex-1 text-center font-mono font-bold text-lg px-3 py-2 rounded bg-background border"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(verificationCode || '');
                    toast({
                      title: "Kopyalandı!",
                      description: "Doğrulama kodu kopyalandı",
                      duration: 2000,
                    });
                  }}
                  data-testid="button-copy-code"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <a 
              href={botLink || '#'} 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-full block"
            >
              <Button 
                className="w-full" 
                variant="default"
                data-testid="button-open-telegram-bot"
                type="button"
              >
                <FaTelegram className="mr-2 h-4 w-4" />
                Bot'a Git (@ozisite_bot)
              </Button>
            </a>

            <Button 
              className="w-full" 
              onClick={onVerify}
              disabled={isVerifyLoading}
              variant="outline"
              data-testid="button-verify-telegram"
            >
              {isVerifyLoading ? 'Kontrol Ediliyor...' : 'Doğrulamayı Kontrol Et'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
