import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import ImageUpload from "@/components/admin/ImageUpload";
import type { SlidingBanner } from "@shared/schema";

export default function SlidingBannersManagement() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<SlidingBanner | null>(null);
  const [formData, setFormData] = useState({
    imageUrl: "",
    imageSize: "medium",
    link: "",
    linkTarget: "_blank",
    buttonText: "",
    sortOrder: 0,
    status: "active",
  });

  const { data: banners, isLoading } = useQuery<SlidingBanner[]>({
    queryKey: ['/api/sliding-banners/all'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('POST', '/api/sliding-banners', data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Kayan banner oluşturuldu." });
      queryClient.invalidateQueries({ queryKey: ['/api/sliding-banners'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sliding-banners/all'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) =>
      await apiRequest('PATCH', `/api/sliding-banners/${id}`, data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Kayan banner güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/sliding-banners'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sliding-banners/all'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => await apiRequest('DELETE', `/api/sliding-banners/${id}`, {}),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Kayan banner silindi." });
      queryClient.invalidateQueries({ queryKey: ['/api/sliding-banners'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sliding-banners/all'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      imageUrl: "",
      imageSize: "medium",
      link: "",
      linkTarget: "_blank",
      buttonText: "",
      sortOrder: 0,
      status: "active",
    });
    setEditingBanner(null);
  };

  const handleCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleEdit = (banner: SlidingBanner) => {
    setEditingBanner(banner);
    setFormData({
      imageUrl: banner.imageUrl,
      imageSize: banner.imageSize || "medium",
      link: banner.link || "",
      linkTarget: banner.linkTarget,
      buttonText: banner.buttonText || "",
      sortOrder: banner.sortOrder,
      status: banner.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = {
      ...formData,
      sortOrder: Number(formData.sortOrder),
      link: formData.link || null,
      buttonText: formData.buttonText || null,
    };

    if (editingBanner) {
      updateMutation.mutate({ id: editingBanner.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: number) => {
    if (window.confirm("Bu kayan banner'ı silmek istediğinizden emin misiniz?")) {
      deleteMutation.mutate(id);
    }
  };

  const toggleStatus = (banner: SlidingBanner) => {
    const newStatus = banner.status === 'active' ? 'inactive' : 'active';
    updateMutation.mutate({
      id: banner.id,
      data: { status: newStatus }
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Kayan Banner Yönetimi</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">Ana sayfanın üstünde kayan banner'ları yönetin (ozi15.com tarzı)</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-sliding-banner">
          <Plus className="mr-2 h-4 w-4" />
          Yeni Kayan Banner
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kayan Banner'lar ({banners?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {banners && banners.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Sıra</TableHead>
                  <TableHead>Önizleme</TableHead>
                  <TableHead>Buton Metni</TableHead>
                  <TableHead>Link</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead className="text-right">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {banners.map((banner) => (
                  <TableRow key={banner.id} data-testid={`row-sliding-banner-${banner.id}`}>
                    <TableCell className="font-medium">{banner.sortOrder}</TableCell>
                    <TableCell>
                      <img 
                        src={banner.imageUrl} 
                        alt="Banner" 
                        className="h-16 w-28 rounded object-cover"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{banner.buttonText || "-"}</div>
                    </TableCell>
                    <TableCell>
                      {banner.link ? (
                        <a 
                          href={banner.link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline text-sm"
                        >
                          {banner.link.substring(0, 30)}...
                        </a>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleStatus(banner)}
                        className="gap-2"
                        data-testid={`button-toggle-status-${banner.id}`}
                      >
                        {banner.status === 'active' ? (
                          <>
                            <Eye className="h-4 w-4" />
                            <span className="text-green-600">Aktif</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-4 w-4" />
                            <span className="text-muted-foreground">Pasif</span>
                          </>
                        )}
                      </Button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(banner)}
                          data-testid={`button-edit-${banner.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(banner.id)}
                          data-testid={`button-delete-${banner.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Henüz kayan banner bulunmamaktadır.</p>
              <Button onClick={handleCreate} className="mt-4" variant="outline">
                İlk Kayan Banner'ı Ekle
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBanner ? "Kayan Banner Düzenle" : "Yeni Kayan Banner"}</DialogTitle>
            <DialogDescription>
              Üstte kayan banner bilgilerini doldurun. Her banner 1 kez kayacak (tekrar etmeyecek).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <ImageUpload
              label="Banner Görseli *"
              value={formData.imageUrl}
              onChange={(url) => setFormData({ ...formData, imageUrl: url })}
              placeholder="https://example.com/banner.jpg"
              testId="sliding-banner-image"
            />

            {formData.imageUrl && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Önizleme</Label>
                <div className="border rounded-lg overflow-hidden bg-muted/30 p-4">
                  <div className="inline-flex items-center rounded-3xl overflow-hidden bg-card border-2 border-primary/30">
                    <img 
                      src={formData.imageUrl} 
                      alt="Banner önizleme" 
                      className="h-24 w-auto object-cover"
                    />
                    {formData.buttonText && (
                      <div className="px-6 py-3 bg-gradient-to-r from-primary/90 to-primary text-primary-foreground font-bold text-sm uppercase tracking-wide">
                        {formData.buttonText}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="imageSize">Görsel Boyutu</Label>
              <Select
                value={formData.imageSize}
                onValueChange={(value) => setFormData({ ...formData, imageSize: value })}
              >
                <SelectTrigger id="imageSize" data-testid="select-imageSize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="small">Küçük (200x100)</SelectItem>
                  <SelectItem value="medium">Orta (400x200)</SelectItem>
                  <SelectItem value="large">Büyük (800x400)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Banner görselinin yüksekliği - genişlik otomatik ayarlanır</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="buttonText">Buton Metni (opsiyonel)</Label>
                <Input
                  id="buttonText"
                  value={formData.buttonText}
                  onChange={(e) => setFormData({ ...formData, buttonText: e.target.value })}
                  placeholder="Örn: GİRİŞ YAP"
                  data-testid="input-button-text"
                />
                <p className="text-xs text-muted-foreground">Banner'ın sağında görünecek buton metni</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sortOrder">Sıralama</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={formData.sortOrder}
                  onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                  data-testid="input-sort-order"
                />
                <p className="text-xs text-muted-foreground">Küçük sayılar önce görünür</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="link">Link (opsiyonel)</Label>
              <Input
                id="link"
                value={formData.link}
                onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                placeholder="https://example.com"
                data-testid="input-link"
              />
              <p className="text-xs text-muted-foreground">Banner'a tıklandığında gidilecek adres</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="linkTarget">Link Hedefi</Label>
                <Select
                  value={formData.linkTarget}
                  onValueChange={(value) => setFormData({ ...formData, linkTarget: value })}
                >
                  <SelectTrigger data-testid="select-link-target">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_blank">Yeni Sekme</SelectItem>
                    <SelectItem value="_self">Aynı Sekme</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Durum</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger data-testid="select-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Aktif</SelectItem>
                    <SelectItem value="inactive">Pasif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                data-testid="button-cancel"
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                data-testid="button-save"
              >
                {createMutation.isPending || updateMutation.isPending ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
