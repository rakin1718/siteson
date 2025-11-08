import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ImageUpload from "@/components/admin/ImageUpload";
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
import { Plus, Pencil, Trash2, Eye, EyeOff, Maximize2, Minimize2 } from "lucide-react";
import type { Banner } from "@shared/schema";

export default function BannersManagement() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [formData, setFormData] = useState({
    imageUrl: "",
    link: "",
    linkTarget: "_blank",
    title: "",
    subtitle: "",
    sortOrder: 0,
    status: "active",
    objectFit: "cover",
  });

  const { data: banners, isLoading } = useQuery<Banner[]>({
    queryKey: ['/api/banners/all'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('POST', '/api/banners', data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Banner oluşturuldu." });
      queryClient.invalidateQueries({ queryKey: ['/api/banners'] });
      queryClient.invalidateQueries({ queryKey: ['/api/banners/all'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) =>
      await apiRequest('PATCH', `/api/banners/${id}`, data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Banner güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/banners'] });
      queryClient.invalidateQueries({ queryKey: ['/api/banners/all'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => await apiRequest('DELETE', `/api/banners/${id}`, {}),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Banner silindi." });
      queryClient.invalidateQueries({ queryKey: ['/api/banners'] });
      queryClient.invalidateQueries({ queryKey: ['/api/banners/all'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      imageUrl: "",
      link: "",
      linkTarget: "_blank",
      title: "",
      subtitle: "",
      sortOrder: 0,
      status: "active",
      objectFit: "cover",
    });
    setEditingBanner(null);
  };

  const handleCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleEdit = (banner: Banner) => {
    setEditingBanner(banner);
    setFormData({
      imageUrl: banner.imageUrl,
      link: banner.link || "",
      linkTarget: banner.linkTarget,
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      sortOrder: banner.sortOrder,
      status: banner.status,
      objectFit: banner.objectFit || "cover",
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = {
      ...formData,
      sortOrder: Number(formData.sortOrder),
      link: formData.link || null,
      title: formData.title || null,
      subtitle: formData.subtitle || null,
    };

    if (editingBanner) {
      updateMutation.mutate({ id: editingBanner.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: number) => {
    if (window.confirm("Bu banner'ı silmek istediğinizden emin misiniz?")) {
      deleteMutation.mutate(id);
    }
  };

  const toggleStatus = (banner: Banner) => {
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
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Banner Slider Yönetimi</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">Ana sayfadaki büyük banner slider'ını yönetin</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-banner">
          <Plus className="mr-2 h-4 w-4" />
          Yeni Banner
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Bannerlar ({banners?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {banners && banners.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Sıra</TableHead>
                  <TableHead>Önizleme</TableHead>
                  <TableHead>Başlık</TableHead>
                  <TableHead>Sığdırma</TableHead>
                  <TableHead>Link</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead className="text-right">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {banners.map((banner) => (
                  <TableRow key={banner.id} data-testid={`row-banner-${banner.id}`}>
                    <TableCell className="font-medium">{banner.sortOrder}</TableCell>
                    <TableCell>
                      <img 
                        src={banner.imageUrl} 
                        alt={banner.title || "Banner"} 
                        className={`h-16 w-28 rounded ${banner.objectFit === 'contain' ? 'object-contain' : 'object-cover'}`}
                        style={{ objectFit: (banner.objectFit === 'contain' ? 'contain' : 'cover') as 'contain' | 'cover' }}
                      />
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{banner.title || "-"}</div>
                        {banner.subtitle && (
                          <div className="text-sm text-muted-foreground">{banner.subtitle}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        {banner.objectFit === 'contain' ? (
                          <>
                            <Minimize2 className="h-3 w-3" />
                            Sığdır
                          </>
                        ) : (
                          <>
                            <Maximize2 className="h-3 w-3" />
                            Kaplama
                          </>
                        )}
                      </div>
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
              <p className="text-muted-foreground">Henüz banner bulunmamaktadır.</p>
              <Button onClick={handleCreate} className="mt-4" variant="outline">
                İlk Banner'ı Ekle
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBanner ? "Banner Düzenle" : "Yeni Banner"}</DialogTitle>
            <DialogDescription>
              Banner bilgilerini doldurun ve kaydedin.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <ImageUpload
              label="Banner Görseli *"
              value={formData.imageUrl}
              onChange={(url) => setFormData({ ...formData, imageUrl: url })}
              placeholder="https://example.com/banner.jpg"
              testId="banner-image"
            />

            {/* Preview */}
            {formData.imageUrl && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Önizleme</Label>
                <div className="border rounded-lg overflow-hidden bg-muted/30">
                  <div className="aspect-[21/9] w-full relative">
                    <img 
                      src={formData.imageUrl} 
                      alt="Banner önizleme" 
                      className="w-full h-full"
                      style={{ objectFit: (formData.objectFit === 'contain' ? 'contain' : 'cover') as 'contain' | 'cover' }}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = "";
                      }}
                    />
                  </div>
                  <div className="p-3 bg-card border-t">
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium">Sığdırma Modu:</span> {formData.objectFit === 'contain' ? 'Sığdır (kenar boşlukları olabilir)' : 'Kaplama (tam ekran)'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Başlık (opsiyonel)</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Banner başlığı"
                  data-testid="input-title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subtitle">Alt Başlık (opsiyonel)</Label>
                <Input
                  id="subtitle"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  placeholder="Banner alt başlığı"
                  data-testid="input-subtitle"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="link">Link</Label>
              <Input
                id="link"
                value={formData.link}
                onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                placeholder="https://example.com"
                data-testid="input-link"
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="objectFit" className="flex items-center gap-1">
                  Sığdırma
                  {formData.objectFit === 'contain' ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
                </Label>
                <Select
                  value={formData.objectFit}
                  onValueChange={(value) => setFormData({ ...formData, objectFit: value })}
                >
                  <SelectTrigger id="objectFit" data-testid="select-objectFit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cover">Kaplama (Tam)</SelectItem>
                    <SelectItem value="contain">Sığdır (Tümü)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="linkTarget">Link Hedefi</Label>
                <Select
                  value={formData.linkTarget}
                  onValueChange={(value) => setFormData({ ...formData, linkTarget: value })}
                >
                  <SelectTrigger id="linkTarget" data-testid="select-linkTarget">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_blank">Yeni Sekme</SelectItem>
                    <SelectItem value="_self">Aynı Sekme</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sortOrder">Sıra</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={formData.sortOrder}
                  onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                  data-testid="input-sortOrder"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Durum</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger id="status" data-testid="select-status">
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
                data-testid="button-submit"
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
