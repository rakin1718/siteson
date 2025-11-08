import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Loader2, Instagram, Youtube, ImageIcon, Upload, X } from "lucide-react";
import { FaTelegram } from "react-icons/fa";
import type { SiteSetting } from "@shared/schema";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SocialMediaSettings() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string>("");
  const [formData, setFormData] = useState({
    telegramUrl: "",
    instagramUrl: "",
    youtubeUrl: "",
    logoUrl: "",
    marqueeText: "",
  });

  const { data: siteSettings, isLoading } = useQuery<SiteSetting[]>({
    queryKey: ['/api/site-settings'],
  });

  useEffect(() => {
    if (siteSettings) {
      const logoUrl = siteSettings.find(s => s.key === 'logoUrl')?.value || "";
      setFormData({
        telegramUrl: siteSettings.find(s => s.key === 'telegramUrl')?.value || "",
        instagramUrl: siteSettings.find(s => s.key === 'instagramUrl')?.value || "",
        youtubeUrl: siteSettings.find(s => s.key === 'youtubeUrl')?.value || "",
        logoUrl: logoUrl,
        marqueeText: siteSettings.find(s => s.key === 'marqueeText')?.value || "",
      });
      if (logoUrl) {
        setUploadPreview(logoUrl);
      }
    }
  }, [siteSettings]);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Dosya yüklenemedi');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({ title: "Başarılı", description: "Dosya yüklendi" });
      setFormData({ ...formData, logoUrl: data.url });
      setUploadPreview(data.url);
      setUploadedFile(null);
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
      setUploadedFile(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('PUT', '/api/site-settings', data),
    onSuccess: async () => {
      toast({ title: "Başarılı", description: "Ayarlar güncellendi. Sayfa yenileniyor..." });
      await queryClient.invalidateQueries({ queryKey: ['/api/site-settings'] });
      await queryClient.refetchQueries({ queryKey: ['/api/site-settings'] });
      // Force page reload to ensure logo updates everywhere
      setTimeout(() => {
        window.location.reload();
      }, 500);
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        toast({ 
          title: "Hata", 
          description: "Sadece resim dosyaları yüklenebilir", 
          variant: "destructive" 
        });
        return;
      }
      
      // Check file size (100MB)
      if (file.size > 100 * 1024 * 1024) {
        toast({ 
          title: "Hata", 
          description: "Dosya boyutu maksimum 100MB olmalıdır", 
          variant: "destructive" 
        });
        return;
      }
      
      setUploadedFile(file);
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick = () => {
    if (uploadedFile) {
      uploadMutation.mutate(uploadedFile);
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleClearUpload = () => {
    setUploadedFile(null);
    setUploadPreview(formData.logoUrl);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const settings = [
      { key: 'telegramUrl', value: formData.telegramUrl },
      { key: 'instagramUrl', value: formData.instagramUrl },
      { key: 'youtubeUrl', value: formData.youtubeUrl },
      { key: 'logoUrl', value: formData.logoUrl },
      { key: 'marqueeText', value: formData.marqueeText },
    ];

    updateMutation.mutate({ settings });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Site Ayarları</h1>
        <p className="text-sm md:text-base text-muted-foreground mt-2">Sosyal medya linkleri ve logo ayarlarını yönetin</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Logo Ayarları</CardTitle>
          <CardDescription>Site logosunu URL ile veya dosya yükleyerek ekleyin</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="url" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="url">URL Gir</TabsTrigger>
              <TabsTrigger value="upload">Dosya Yükle</TabsTrigger>
            </TabsList>
            
            <TabsContent value="url" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="logo-url" className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Logo URL
                </Label>
                <Input
                  id="logo-url"
                  type="url"
                  placeholder="https://example.com/logo.png"
                  value={formData.logoUrl}
                  onChange={(e) => {
                    setFormData({ ...formData, logoUrl: e.target.value });
                    setUploadPreview(e.target.value);
                  }}
                  data-testid="input-logo-url"
                />
                <p className="text-xs text-muted-foreground">Logo görselinin URL'ini girin</p>
              </div>
              
              {uploadPreview && (
                <div className="mt-4">
                  <Label className="text-sm mb-2 block">Önizleme</Label>
                  <div className="border rounded-md p-4 bg-muted/30">
                    <img 
                      src={uploadPreview} 
                      alt="Logo önizleme" 
                      className="h-20 object-contain"
                      onError={() => setUploadPreview("")}
                    />
                  </div>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="upload" className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Logo Dosyası
                </Label>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  data-testid="input-logo-file"
                />
                
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleUploadClick}
                    disabled={uploadMutation.isPending}
                    className="flex-1"
                    data-testid="button-select-file"
                  >
                    {uploadMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Yükleniyor...
                      </>
                    ) : uploadedFile ? (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Yükle
                      </>
                    ) : (
                      <>
                        <ImageIcon className="mr-2 h-4 w-4" />
                        Dosya Seç
                      </>
                    )}
                  </Button>
                  
                  {uploadedFile && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleClearUpload}
                      data-testid="button-clear-file"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                
                {uploadedFile && (
                  <p className="text-xs text-muted-foreground">
                    Seçilen: {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(2)} KB)
                  </p>
                )}
                
                <p className="text-xs text-muted-foreground">
                  Maksimum 100MB, sadece resim dosyaları
                </p>
              </div>
              
              {uploadPreview && (
                <div className="mt-4">
                  <Label className="text-sm mb-2 block">Önizleme</Label>
                  <div className="border rounded-md p-4 bg-muted/30">
                    <img 
                      src={uploadPreview} 
                      alt="Logo önizleme" 
                      className="h-20 object-contain"
                    />
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kayan Bant Ayarları</CardTitle>
          <CardDescription>Üstteki kayan bant yazısını düzenleyin</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="marquee-text">Kayan Bant Metni</Label>
            <Input
              id="marquee-text"
              type="text"
              placeholder="Hoş Geldiniz! En İyi Promosyonlar Burada!"
              value={formData.marqueeText}
              onChange={(e) => setFormData({ ...formData, marqueeText: e.target.value })}
              data-testid="input-marquee-text"
            />
            <p className="text-xs text-muted-foreground">
              Ana sayfanın en üstündeki kayan yazı metni
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sosyal Medya Linkleri</CardTitle>
          <CardDescription>Üstteki kayan bantta görünecek sosyal medya hesaplarınızın linklerini girin</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="telegram" className="flex items-center gap-2">
                <FaTelegram className="h-4 w-4 text-[#0088cc]" />
                Telegram
              </Label>
              <Input
                id="telegram"
                type="url"
                placeholder="https://t.me/kanaliniz"
                value={formData.telegramUrl}
                onChange={(e) => setFormData({ ...formData, telegramUrl: e.target.value })}
                data-testid="input-telegram-url"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="instagram" className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-pink-500" />
                Instagram
              </Label>
              <Input
                id="instagram"
                type="url"
                placeholder="https://instagram.com/hesabiniz"
                value={formData.instagramUrl}
                onChange={(e) => setFormData({ ...formData, instagramUrl: e.target.value })}
                data-testid="input-instagram-url"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="youtube" className="flex items-center gap-2">
                <Youtube className="h-4 w-4 text-red-600" />
                YouTube
              </Label>
              <Input
                id="youtube"
                type="url"
                placeholder="https://youtube.com/kanaliniz"
                value={formData.youtubeUrl}
                onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })}
                data-testid="input-youtube-url"
              />
            </div>

            <Button 
              type="submit" 
              disabled={updateMutation.isPending}
              data-testid="button-save-social"
            >
              {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Kaydet
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
