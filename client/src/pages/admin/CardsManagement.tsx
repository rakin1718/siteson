import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import ImageUpload from "@/components/admin/ImageUpload";
import type { Card as CardType } from "@shared/schema";

export default function CardsManagement() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CardType | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    subtitle: "",
    logoUrl: "",
    link: "",
    linkTarget: "_blank",
    backgroundColor: "#8b5cf6",
    backgroundImageUrl: "",
    status: "published",
    sortOrder: 0,
    category: "",
  });

  const { data: cards, isLoading } = useQuery<CardType[]>({
    queryKey: ['/api/cards/all'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('POST', '/api/cards', data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Kart oluşturuldu." });
      queryClient.invalidateQueries({ queryKey: ['/api/cards'] });
      queryClient.invalidateQueries({ queryKey: ['/api/cards/all'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) =>
      await apiRequest('PATCH', `/api/cards/${id}`, data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Kart güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/cards'] });
      queryClient.invalidateQueries({ queryKey: ['/api/cards/all'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => await apiRequest('DELETE', `/api/cards/${id}`, {}),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Kart silindi." });
      queryClient.invalidateQueries({ queryKey: ['/api/cards'] });
      queryClient.invalidateQueries({ queryKey: ['/api/cards/all'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      subtitle: "",
      logoUrl: "",
      link: "",
      linkTarget: "_blank",
      backgroundColor: "#8b5cf6",
      backgroundImageUrl: "",
      status: "published",
      sortOrder: 0,
      category: "",
    });
    setEditingCard(null);
  };

  const handleEdit = (card: CardType) => {
    setEditingCard(card);
    setFormData({
      title: card.title,
      subtitle: card.subtitle || "",
      logoUrl: card.logoUrl || "",
      link: card.link,
      linkTarget: card.linkTarget,
      backgroundColor: card.backgroundColor || "#8b5cf6",
      backgroundImageUrl: card.backgroundImageUrl || "",
      status: card.status,
      sortOrder: card.sortOrder,
      category: card.category || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCard) {
      updateMutation.mutate({ id: editingCard.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Bu kartı silmek istediğinizden emin misiniz?")) {
      deleteMutation.mutate(id);
    }
  };

  const sortedCards = cards?.sort((a, b) => a.sortOrder - b.sortOrder) || [];

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Kart Yönetimi</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-2">Promosyon kartlarını yönetin</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()} data-testid="button-add-card">
              <Plus className="h-4 w-4 mr-2" />
              Yeni Kart Ekle
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingCard ? "Kartı Düzenle" : "Yeni Kart Ekle"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Üst Başlık *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    data-testid="input-card-title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subtitle">Alt Başlık</Label>
                  <Input
                    id="subtitle"
                    value={formData.subtitle}
                    onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    data-testid="input-card-subtitle"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Logo Görseli</Label>
                <ImageUpload
                  value={formData.logoUrl}
                  onChange={(url) => setFormData({ ...formData, logoUrl: url })}
                  label="Logo yükle veya URL girin"
                  testId="card-logo"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="link">Link *</Label>
                  <Input
                    id="link"
                    value={formData.link}
                    onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                    placeholder="https://example.com"
                    required
                    data-testid="input-card-link"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="linkTarget">Link Açılış</Label>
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="backgroundColor">Arka Plan Rengi</Label>
                <Input
                  id="backgroundColor"
                  type="color"
                  value={formData.backgroundColor}
                  onChange={(e) => setFormData({ ...formData, backgroundColor: e.target.value })}
                  data-testid="input-card-bg-color"
                />
              </div>

              <div className="space-y-2">
                <Label>Arka Plan Görseli</Label>
                <ImageUpload
                  value={formData.backgroundImageUrl}
                  onChange={(url) => setFormData({ ...formData, backgroundImageUrl: url })}
                  label="Arka plan görseli yükle veya URL girin"
                  testId="card-bg-image"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status">Durum</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger data-testid="select-card-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="published">Yayında</SelectItem>
                      <SelectItem value="draft">Taslak</SelectItem>
                      <SelectItem value="hidden">Gizli</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sortOrder">Sıralama</Label>
                  <Input
                    id="sortOrder"
                    type="number"
                    min="0"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value === '' ? 0 : parseInt(e.target.value) || 0 })}
                    placeholder="0"
                    data-testid="input-card-sort"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Kategori</Label>
                  <Input
                    id="category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    data-testid="input-card-category"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  İptal
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-card">
                  {editingCard ? "Güncelle" : "Oluştur"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : sortedCards.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="cards-management-grid">
          {sortedCards.map((card) => (
            <Card key={card.id} className="hover-elevate">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="truncate">{card.title}</span>
                  {card.status === 'published' ? (
                    <Eye className="h-4 w-4 text-green-600" />
                  ) : (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p className="text-muted-foreground">{card.subtitle}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Sıra: {card.sortOrder}</span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      card.status === 'published' ? 'bg-green-100 text-green-800' :
                      card.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {card.status === 'published' ? 'Yayında' : card.status === 'draft' ? 'Taslak' : 'Gizli'}
                    </span>
                  </div>
                  <div className="flex space-x-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(card)}
                      data-testid={`button-edit-card-${card.id}`}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(card.id)}
                      data-testid={`button-delete-card-${card.id}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-muted-foreground">Henüz kart eklenmemiş.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
