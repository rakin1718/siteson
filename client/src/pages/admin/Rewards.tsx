import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Pencil, Trash2, Gift } from "lucide-react";
import type { Reward } from "@shared/schema";
import ImageUpload from "@/components/admin/ImageUpload";

export default function RewardsAdmin() {
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<Reward | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    imageUrl: "",
    pointsCost: 100,
    isActive: true,
    stock: null as number | null,
    sortOrder: 0,
  });

  const { data: rewards = [], isLoading } = useQuery<Reward[]>({
    queryKey: ['/api/rewards'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('POST', '/api/rewards', data),
    onSuccess: () => {
      toast({ title: "Başarılı!", description: "Ödül oluşturuldu" });
      queryClient.invalidateQueries({ queryKey: ['/api/rewards'] });
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) =>
      await apiRequest('PATCH', `/api/rewards/${id}`, data),
    onSuccess: () => {
      toast({ title: "Başarılı!", description: "Ödül güncellendi" });
      queryClient.invalidateQueries({ queryKey: ['/api/rewards'] });
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => await apiRequest('DELETE', `/api/rewards/${id}`),
    onSuccess: () => {
      toast({ title: "Başarılı!", description: "Ödül silindi" });
      queryClient.invalidateQueries({ queryKey: ['/api/rewards'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      imageUrl: "",
      pointsCost: 100,
      isActive: true,
      stock: null,
      sortOrder: 0,
    });
    setEditingReward(null);
    setIsFormOpen(false);
  };

  const handleEdit = (reward: Reward) => {
    setEditingReward(reward);
    setFormData({
      title: reward.title,
      description: reward.description,
      imageUrl: reward.imageUrl,
      pointsCost: reward.pointsCost,
      isActive: reward.isActive,
      stock: reward.stock,
      sortOrder: reward.sortOrder,
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingReward) {
      updateMutation.mutate({ id: editingReward.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Bu ödülü silmek istediğinizden emin misiniz?")) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Market Yönetimi</h1>
          <p className="text-sm md:text-base text-muted-foreground">Kullanıcıların puanla satın alabileceği ödülleri yönetin</p>
        </div>
        <Button
          onClick={() => setIsFormOpen(!isFormOpen)}
          data-testid="button-toggle-reward-form"
        >
          <Plus className="h-4 w-4 mr-2" />
          Yeni Ödül
        </Button>
      </div>

      {isFormOpen && (
        <Card data-testid="card-reward-form">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5" />
              {editingReward ? "Ödül Düzenle" : "Yeni Ödül Ekle"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="title">Ödül Başlığı *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    data-testid="input-reward-title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pointsCost">Puan Maliyeti *</Label>
                  <Input
                    id="pointsCost"
                    type="number"
                    min="1"
                    value={formData.pointsCost}
                    onChange={(e) => setFormData({ ...formData, pointsCost: parseInt(e.target.value) })}
                    required
                    data-testid="input-reward-points"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Açıklama *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  required
                  data-testid="input-reward-description"
                />
              </div>

              <div className="space-y-2">
                <ImageUpload
                  label="Ödül Görseli"
                  value={formData.imageUrl}
                  onChange={(url) => setFormData({ ...formData, imageUrl: url })}
                  data-testid="upload-reward-image"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="stock">Stok (Boş = Sınırsız)</Label>
                  <Input
                    id="stock"
                    type="number"
                    min="0"
                    value={formData.stock || ""}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value ? parseInt(e.target.value) : null })}
                    data-testid="input-reward-stock"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sortOrder">Sıralama</Label>
                  <Input
                    id="sortOrder"
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) })}
                    data-testid="input-reward-sort"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  data-testid="switch-reward-active"
                />
                <Label htmlFor="isActive">Aktif</Label>
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit-reward"
                >
                  {editingReward ? "Güncelle" : "Oluştur"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  data-testid="button-cancel-reward"
                >
                  İptal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Ödüller Listesi</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground">Yükleniyor...</p>
          ) : rewards.length === 0 ? (
            <p className="text-center text-muted-foreground">Henüz ödül eklenmedi</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Görsel</TableHead>
                  <TableHead>Başlık</TableHead>
                  <TableHead>Açıklama</TableHead>
                  <TableHead>Puan</TableHead>
                  <TableHead>Stok</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead>İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rewards.map((reward) => (
                  <TableRow key={reward.id} data-testid={`row-reward-${reward.id}`}>
                    <TableCell>
                      <img
                        src={reward.imageUrl}
                        alt={reward.title}
                        className="h-12 w-12 object-cover rounded"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{reward.title}</TableCell>
                    <TableCell className="max-w-xs truncate">{reward.description}</TableCell>
                    <TableCell>{reward.pointsCost} puan</TableCell>
                    <TableCell>{reward.stock || "Sınırsız"}</TableCell>
                    <TableCell>
                      <span className={reward.isActive ? "text-green-600" : "text-gray-400"}>
                        {reward.isActive ? "Aktif" : "Pasif"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => handleEdit(reward)}
                          data-testid={`button-edit-reward-${reward.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => handleDelete(reward.id)}
                          data-testid={`button-delete-reward-${reward.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
