import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Users, Save } from "lucide-react";
import { FaTelegram, FaYoutube, FaInstagram } from "react-icons/fa";

export default function SocialVerificationSettings() {
  const { toast } = useToast();
  const [telegramPoints, setTelegramPoints] = useState("");
  const [youtubePoints, setYoutubePoints] = useState("");
  const [instagramPoints, setInstagramPoints] = useState("");

  const { data: settings, isLoading } = useQuery<any[]>({
    queryKey: ['/api/site-settings'],
  });

  // Load settings into form when data is fetched
  if (settings && !telegramPoints && !youtubePoints && !instagramPoints) {
    const telegram = settings.find(s => s.key === 'telegram_points');
    const youtube = settings.find(s => s.key === 'youtube_points');
    const instagram = settings.find(s => s.key === 'instagram_points');
    
    setTelegramPoints(telegram?.value || '100');
    setYoutubePoints(youtube?.value || '150');
    setInstagramPoints(instagram?.value || '150');
  }

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: { telegram: string; youtube: string; instagram: string }) => {
      await apiRequest('PUT', '/api/site-settings', {
        settings: [
          { key: 'telegram_points', value: data.telegram },
          { key: 'youtube_points', value: data.youtube },
          { key: 'instagram_points', value: data.instagram },
        ]
      });
    },
    onSuccess: () => {
      toast({
        title: "Başarılı!",
        description: "Sosyal medya doğrulama ayarları güncellendi",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/site-settings'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettingsMutation.mutate({
      telegram: telegramPoints,
      youtube: youtubePoints,
      instagram: instagramPoints,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2 md:gap-3">
          <Users className="h-6 w-6 md:h-8 md:w-8 text-primary" />
          Sosyal Medya Doğrulama Ayarları
        </h1>
        <p className="text-muted-foreground mt-2">
          Her platform için kazanılacak puan miktarlarını ayarlayın
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Puan Ayarları</CardTitle>
            <CardDescription>
              Kullanıcılar sosyal medya hesaplarını doğruladığında kazanacakları puan miktarları
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Telegram */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <FaTelegram className="h-5 w-5 text-[#0088cc]" />
                <span>Telegram Doğrulama Puanı</span>
              </Label>
              <Input
                type="number"
                min="0"
                value={telegramPoints}
                onChange={(e) => setTelegramPoints(e.target.value)}
                placeholder="100"
                required
                data-testid="input-telegram-points"
              />
              <p className="text-xs text-muted-foreground">
                Telegram grubu üyeliği otomatik doğrulanır
              </p>
            </div>

            {/* YouTube */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <FaYoutube className="h-5 w-5 text-red-600" />
                <span>YouTube Doğrulama Puanı</span>
              </Label>
              <Input
                type="number"
                min="0"
                value={youtubePoints}
                onChange={(e) => setYoutubePoints(e.target.value)}
                placeholder="150"
                required
                data-testid="input-youtube-points"
              />
              <p className="text-xs text-muted-foreground">
                YouTube kanalları admin tarafından manuel doğrulanır
              </p>
            </div>

            {/* Instagram */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <FaInstagram className="h-5 w-5 text-pink-600" />
                <span>Instagram Doğrulama Puanı</span>
              </Label>
              <Input
                type="number"
                min="0"
                value={instagramPoints}
                onChange={(e) => setInstagramPoints(e.target.value)}
                placeholder="150"
                required
                data-testid="input-instagram-points"
              />
              <p className="text-xs text-muted-foreground">
                Instagram hesapları admin tarafından manuel doğrulanır
              </p>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-settings"
            >
              <Save className="h-4 w-4 mr-2" />
              {updateSettingsMutation.isPending ? "Kaydediliyor..." : "Ayarları Kaydet"}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
