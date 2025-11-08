import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Info, Grid3x3, Ticket, Image as ImageIcon } from "lucide-react";
import ImageUpload from "@/components/admin/ImageUpload";
import type { TicketSetting, SiteSetting } from "@shared/schema";

export default function TicketSettings() {
  const { toast } = useToast();
  const [ticketFormData, setTicketFormData] = useState({
    ticketPrice: 500,
    minimumInvestment: 100,
    infoMessage: "1 Bilet = 500₺",
  });

  const [gridFormData, setGridFormData] = useState({
    gridColumnsDesktop: "3",
    gridColumnsTablet: "2",
    gridColumnsMobile: "1",
  });

  const [welcomeFormData, setWelcomeFormData] = useState({
    welcomeBannerImage: "",
    welcomeBannerTitle: "Hoş Geldiniz!",
    welcomeBannerSubtitle: "En iyi bahis sitelerini keşfedin ve özel promosyonlardan yararlanın!",
  });

  const { data: ticketSettings, isLoading: isLoadingTicket } = useQuery<TicketSetting>({
    queryKey: ['/api/ticket-settings'],
  });

  const { data: siteSettings, isLoading: isLoadingSite } = useQuery<SiteSetting[]>({
    queryKey: ['/api/site-settings'],
  });

  useEffect(() => {
    if (ticketSettings) {
      setTicketFormData({
        ticketPrice: ticketSettings.ticketPrice,
        minimumInvestment: ticketSettings.minimumInvestment,
        infoMessage: ticketSettings.infoMessage,
      });
    }
  }, [ticketSettings]);

  useEffect(() => {
    if (siteSettings && siteSettings.length > 0) {
      const gridDesktop = siteSettings.find(s => s.key === 'gridColumnsDesktop');
      const gridTablet = siteSettings.find(s => s.key === 'gridColumnsTablet');
      const gridMobile = siteSettings.find(s => s.key === 'gridColumnsMobile');

      setGridFormData({
        gridColumnsDesktop: gridDesktop?.value || "3",
        gridColumnsTablet: gridTablet?.value || "2",
        gridColumnsMobile: gridMobile?.value || "1",
      });

      const welcomeImage = siteSettings.find(s => s.key === 'welcomeBannerImage');
      const welcomeTitle = siteSettings.find(s => s.key === 'welcomeBannerTitle');
      const welcomeSubtitle = siteSettings.find(s => s.key === 'welcomeBannerSubtitle');

      setWelcomeFormData({
        welcomeBannerImage: welcomeImage?.value || "",
        welcomeBannerTitle: welcomeTitle?.value || "Hoş Geldiniz!",
        welcomeBannerSubtitle: welcomeSubtitle?.value || "En iyi bahis sitelerini keşfedin ve özel promosyonlardan yararlanın!",
      });
    }
  }, [siteSettings]);

  const updateTicketMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('PATCH', '/api/ticket-settings', data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Bilet ayarları güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/ticket-settings'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const updateGridMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('PUT', '/api/site-settings', data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Grid ayarları güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/site-settings'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = {
      ticketPrice: Number(ticketFormData.ticketPrice),
      minimumInvestment: Number(ticketFormData.minimumInvestment),
      infoMessage: ticketFormData.infoMessage,
    };

    updateTicketMutation.mutate(data);
  };

  const handleGridSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = {
      settings: [
        { key: 'gridColumnsDesktop', value: gridFormData.gridColumnsDesktop },
        { key: 'gridColumnsTablet', value: gridFormData.gridColumnsTablet },
        { key: 'gridColumnsMobile', value: gridFormData.gridColumnsMobile },
      ]
    };

    updateGridMutation.mutate(data);
  };

  const updateWelcomeMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('PUT', '/api/site-settings', data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Karşılama banner ayarları güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/site-settings'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const handleWelcomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = {
      settings: [
        { key: 'welcomeBannerImage', value: welcomeFormData.welcomeBannerImage },
        { key: 'welcomeBannerTitle', value: welcomeFormData.welcomeBannerTitle },
        { key: 'welcomeBannerSubtitle', value: welcomeFormData.welcomeBannerSubtitle },
      ]
    };

    updateWelcomeMutation.mutate(data);
  };

  if (isLoadingTicket || isLoadingSite) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Site Ayarları</h1>
        <p className="text-sm md:text-base text-muted-foreground mt-1">Bilet sistemi ve grid görünümünü yapılandırın</p>
      </div>

      <Tabs defaultValue="grid" className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-2xl">
          <TabsTrigger value="grid" data-testid="tab-grid-settings">
            <Grid3x3 className="h-4 w-4 mr-2" />
            Grid Sistemi
          </TabsTrigger>
          <TabsTrigger value="ticket" data-testid="tab-ticket-settings">
            <Ticket className="h-4 w-4 mr-2" />
            Bilet Ayarları
          </TabsTrigger>
          <TabsTrigger value="welcome" data-testid="tab-welcome-settings">
            <ImageIcon className="h-4 w-4 mr-2" />
            Karşılama Banneri
          </TabsTrigger>
        </TabsList>

        {/* Grid Settings Tab */}
        <TabsContent value="grid" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Kart Grid Sistemi</CardTitle>
              <CardDescription>
                Ana sayfada kaç sütun promosyon kartı gösterileceğini ayarlayın
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGridSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="gridColumnsDesktop">Masaüstü (Desktop) - Sütun Sayısı *</Label>
                  <Input
                    id="gridColumnsDesktop"
                    type="number"
                    min="1"
                    max="6"
                    value={gridFormData.gridColumnsDesktop}
                    onChange={(e) => setGridFormData({ ...gridFormData, gridColumnsDesktop: e.target.value })}
                    required
                    data-testid="input-grid-desktop"
                  />
                  <p className="text-sm text-muted-foreground">
                    Büyük ekranlarda yan yana kaç kart görünsün (1-6 arası, önerilen: 3)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gridColumnsTablet">Tablet - Sütun Sayısı *</Label>
                  <Input
                    id="gridColumnsTablet"
                    type="number"
                    min="1"
                    max="4"
                    value={gridFormData.gridColumnsTablet}
                    onChange={(e) => setGridFormData({ ...gridFormData, gridColumnsTablet: e.target.value })}
                    required
                    data-testid="input-grid-tablet"
                  />
                  <p className="text-sm text-muted-foreground">
                    Tablet ekranlarda yan yana kaç kart görünsün (1-4 arası, önerilen: 2)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gridColumnsMobile">Mobil - Sütun Sayısı *</Label>
                  <Input
                    id="gridColumnsMobile"
                    type="number"
                    min="1"
                    max="2"
                    value={gridFormData.gridColumnsMobile}
                    onChange={(e) => setGridFormData({ ...gridFormData, gridColumnsMobile: e.target.value })}
                    required
                    data-testid="input-grid-mobile"
                  />
                  <p className="text-sm text-muted-foreground">
                    Mobil ekranlarda yan yana kaç kart görünsün (1-2 arası, önerilen: 1)
                  </p>
                </div>

                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <div className="flex items-start gap-2">
                    <Info className="h-5 w-5 text-primary mt-0.5" />
                    <div className="text-sm space-y-1">
                      <p className="font-medium">Önizleme:</p>
                      <p className="text-muted-foreground">
                        🖥️ Masaüstü: {gridFormData.gridColumnsDesktop} sütun
                      </p>
                      <p className="text-muted-foreground">
                        📱 Tablet: {gridFormData.gridColumnsTablet} sütun
                      </p>
                      <p className="text-muted-foreground">
                        📱 Mobil: {gridFormData.gridColumnsMobile} sütun
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={updateGridMutation.isPending}
                    data-testid="button-save-grid"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {updateGridMutation.isPending ? "Kaydediliyor..." : "Kaydet"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Ticket Settings Tab */}
        <TabsContent value="ticket" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Hesaplama Kuralları</CardTitle>
              <CardDescription>
                Bilet sayısı otomatik olarak hesaplanır: Bilet Sayısı = Yatırım Tutarı ÷ Bilet Fiyatı
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleTicketSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="ticketPrice">Bilet Fiyatı (₺) *</Label>
                  <Input
                    id="ticketPrice"
                    type="number"
                    min="1"
                    value={ticketFormData.ticketPrice}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, ticketPrice: parseInt(e.target.value) || 0 })}
                    required
                    data-testid="input-ticketPrice"
                  />
                  <p className="text-sm text-muted-foreground">
                    1 bilet için gereken tutar (örn: 500₺)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minimumInvestment">Minimum Yatırım (₺) *</Label>
                  <Input
                    id="minimumInvestment"
                    type="number"
                    min="1"
                    value={ticketFormData.minimumInvestment}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, minimumInvestment: parseInt(e.target.value) || 0 })}
                    required
                    data-testid="input-minimumInvestment"
                  />
                  <p className="text-sm text-muted-foreground">
                    Kabul edilecek minimum yatırım tutarı (örn: 100₺)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="infoMessage">Bilgilendirme Mesajı *</Label>
                  <Textarea
                    id="infoMessage"
                    value={ticketFormData.infoMessage}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, infoMessage: e.target.value })}
                    placeholder="Kullanıcılara gösterilecek bilgilendirme mesajı"
                    rows={3}
                    required
                    data-testid="input-infoMessage"
                  />
                  <p className="text-sm text-muted-foreground">
                    Bilet başvuru formunda gösterilecek bilgi mesajı
                  </p>
                </div>

                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <div className="flex items-start gap-2">
                    <Info className="h-5 w-5 text-primary mt-0.5" />
                    <div className="text-sm space-y-1">
                      <p className="font-medium">Örnek Hesaplama:</p>
                      <p className="text-muted-foreground">
                        Bilet Fiyatı: {ticketFormData.ticketPrice}₺
                      </p>
                      <p className="text-muted-foreground">
                        Yatırım Tutarı: 1500₺
                      </p>
                      <p className="text-muted-foreground">
                        → Bilet Sayısı: {Math.floor(1500 / ticketFormData.ticketPrice)} bilet
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={updateTicketMutation.isPending}
                    data-testid="button-save-ticket"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {updateTicketMutation.isPending ? "Kaydediliyor..." : "Kaydet"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mevcut Ayarlar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Bilet Fiyatı</p>
                  <p className="text-2xl font-bold">{ticketSettings?.ticketPrice}₺</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Minimum Yatırım</p>
                  <p className="text-2xl font-bold">{ticketSettings?.minimumInvestment}₺</p>
                </div>
              </div>
              <div className="mt-4 space-y-1">
                <p className="text-sm text-muted-foreground">Bilgilendirme Mesajı</p>
                <p className="text-base">{ticketSettings?.infoMessage}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Welcome Banner Tab */}
        <TabsContent value="welcome" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Karşılama Banner Ayarları</CardTitle>
              <CardDescription>
                Ana sayfada ilk açılışta gösterilecek karşılama popup'ının içeriğini düzenleyin
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleWelcomeSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label>Banner Görseli</Label>
                  <ImageUpload
                    value={welcomeFormData.welcomeBannerImage}
                    onChange={(url) => setWelcomeFormData({ ...welcomeFormData, welcomeBannerImage: url })}
                    label="Karşılama banner görseli yükle veya URL girin"
                    testId="welcome-banner"
                  />
                  <p className="text-sm text-muted-foreground">
                    Karşılama popup'ında gösterilecek görsel (opsiyonel)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="welcomeTitle">Başlık *</Label>
                  <Input
                    id="welcomeTitle"
                    value={welcomeFormData.welcomeBannerTitle}
                    onChange={(e) => setWelcomeFormData({ ...welcomeFormData, welcomeBannerTitle: e.target.value })}
                    placeholder="Hoş Geldiniz! 🎉"
                    required
                    data-testid="input-welcome-title"
                  />
                  <p className="text-sm text-muted-foreground">
                    Karşılama popup'ının başlık metni
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="welcomeSubtitle">Alt Başlık *</Label>
                  <Textarea
                    id="welcomeSubtitle"
                    value={welcomeFormData.welcomeBannerSubtitle}
                    onChange={(e) => setWelcomeFormData({ ...welcomeFormData, welcomeBannerSubtitle: e.target.value })}
                    placeholder="En iyi bahis sitelerini keşfedin..."
                    rows={3}
                    required
                    data-testid="input-welcome-subtitle"
                  />
                  <p className="text-sm text-muted-foreground">
                    Karşılama popup'ının açıklama metni
                  </p>
                </div>

                {welcomeFormData.welcomeBannerImage && (
                  <div className="bg-muted p-4 rounded-lg">
                    <p className="text-sm font-medium mb-2">Önizleme:</p>
                    <img 
                      src={welcomeFormData.welcomeBannerImage} 
                      alt="Welcome banner preview" 
                      className="w-full max-w-md rounded-lg shadow-md mx-auto"
                    />
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={updateWelcomeMutation.isPending}
                    data-testid="button-save-welcome"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {updateWelcomeMutation.isPending ? "Kaydediliyor..." : "Kaydet"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
