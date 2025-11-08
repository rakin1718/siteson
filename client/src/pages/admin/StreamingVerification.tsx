import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit, Trash2, Radio, Save, X } from "lucide-react";
import type { StreamingVerification, InsertStreamingVerification } from "@shared/schema";

export default function StreamingVerificationManagement() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<InsertStreamingVerification>({
    adminStreamUrl: "",
    isActive: true,
    pointsReward: 100,
    description: "",
  });

  const { data: verifications, isLoading } = useQuery<StreamingVerification[]>({
    queryKey: ['/api/streaming-verifications'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertStreamingVerification) => 
      await apiRequest('POST', '/api/streaming-verifications', data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Yayın doğrulama kuralı oluşturuldu." });
      queryClient.invalidateQueries({ queryKey: ['/api/streaming-verifications'] });
      resetForm();
      setDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertStreamingVerification> }) =>
      await apiRequest('PATCH', `/api/streaming-verifications/${id}`, data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Yayın doğrulama kuralı güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/streaming-verifications'] });
      resetForm();
      setDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => await apiRequest('DELETE', `/api/streaming-verifications/${id}`, {}),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Yayın doğrulama kuralı silindi." });
      queryClient.invalidateQueries({ queryKey: ['/api/streaming-verifications'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      adminStreamUrl: "",
      isActive: true,
      pointsReward: 100,
      description: "",
    });
    setEditingId(null);
  };

  const handleEdit = (verification: StreamingVerification) => {
    setFormData({
      adminStreamUrl: verification.adminStreamUrl,
      isActive: verification.isActive,
      pointsReward: verification.pointsReward,
      description: verification.description || "",
    });
    setEditingId(verification.id);
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingId) {
      updateMutation.mutate({ id: editingId, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Bu yayın doğrulama kuralını silmek istediğinize emin misiniz?")) {
      deleteMutation.mutate(id);
    }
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
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Günlük Puan Sistemi</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">Yayın doğrulama kurallarını yönetin</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm} data-testid="button-add-verification">
              <Plus className="mr-2 h-4 w-4" />
              Yeni Kural Ekle
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl" data-testid="dialog-verification-form">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Yayın Kuralı Düzenle" : "Yeni Yayın Kuralı Ekle"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="adminStreamUrl">Yayın Linki *</Label>
                <Input
                  id="adminStreamUrl"
                  type="url"
                  value={formData.adminStreamUrl}
                  onChange={(e) => setFormData({ ...formData, adminStreamUrl: e.target.value })}
                  placeholder="https://twitch.tv/example veya https://youtube.com/@example"
                  required
                  data-testid="input-stream-url"
                />
                <p className="text-sm text-muted-foreground">
                  Kullanıcıların girmesi gereken yayın linki (Twitch, YouTube, vb.)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pointsReward">Puan Ödülü *</Label>
                <Input
                  id="pointsReward"
                  type="number"
                  min="1"
                  value={formData.pointsReward}
                  onChange={(e) => setFormData({ ...formData, pointsReward: parseInt(e.target.value) || 100 })}
                  required
                  data-testid="input-points-reward"
                />
                <p className="text-sm text-muted-foreground">
                  Başarılı doğrulamada verilecek puan miktarı (varsayılan: 100)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Açıklama</Label>
                <Textarea
                  id="description"
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Bu kuralın açıklaması (opsiyonel)"
                  rows={3}
                  data-testid="input-description"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="h-4 w-4"
                  data-testid="checkbox-active"
                />
                <Label htmlFor="isActive" className="cursor-pointer">
                  Aktif (Sadece bir kural aynı anda aktif olabilir)
                </Label>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm();
                    setDialogOpen(false);
                  }}
                  data-testid="button-cancel"
                >
                  <X className="mr-2 h-4 w-4" />
                  İptal
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-verification"
                >
                  <Save className="mr-2 h-4 w-4" />
                  {createMutation.isPending || updateMutation.isPending ? "Kaydediliyor..." : "Kaydet"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Yayın Doğrulama Kuralları</CardTitle>
          <CardDescription>
            Kullanıcılar kayıt olurken "Yayında mısın?" alanına link girerse, bu linkler ile karşılaştırılır.
            Eşleşen kullanıcıya otomatik puan verilir.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!verifications || verifications.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Radio className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Henüz yayın doğrulama kuralı eklenmemiş</p>
              <p className="text-sm mt-2">Yeni kural eklemek için yukarıdaki butona tıklayın</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Yayın Linki</TableHead>
                  <TableHead>Puan Ödülü</TableHead>
                  <TableHead>Açıklama</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead className="text-right">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {verifications.map((verification) => (
                  <TableRow key={verification.id}>
                    <TableCell className="font-medium">
                      <a 
                        href={verification.adminStreamUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                        data-testid={`link-stream-${verification.id}`}
                      >
                        {verification.adminStreamUrl}
                      </a>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{verification.pointsReward} puan</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {verification.description || "-"}
                    </TableCell>
                    <TableCell>
                      {verification.isActive ? (
                        <Badge variant="default" className="bg-green-600">
                          <Radio className="h-3 w-3 mr-1" />
                          Aktif
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Pasif</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(verification)}
                          data-testid={`button-edit-${verification.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(verification.id)}
                          data-testid={`button-delete-${verification.id}`}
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

      <Card>
        <CardHeader>
          <CardTitle>Nasıl Çalışır?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              <strong>1. Adım:</strong> Admin panelinden bir veya daha fazla yayın linki tanımlayın (örn: Twitch kanalınız)
            </p>
            <p className="text-sm text-muted-foreground">
              <strong>2. Adım:</strong> Kullanıcılar kayıt olurken "Yayında mısın?" alanına kendi yayın linklerini girerler
            </p>
            <p className="text-sm text-muted-foreground">
              <strong>3. Adım:</strong> Sistem otomatik olarak kullanıcının girdiği linki aktif kurallarla karşılaştırır
            </p>
            <p className="text-sm text-muted-foreground">
              <strong>4. Adım:</strong> Eşleşme varsa, kullanıcıya otomatik olarak tanımlanan puan miktarı eklenir
            </p>
          </div>
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm font-medium mb-2">💡 İpucu:</p>
            <p className="text-sm text-muted-foreground">
              Sadece bir kural aynı anda aktif olabilir. Yeni bir kuralı aktif ettiğinizde, diğerleri otomatik olarak pasif hale gelir.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
