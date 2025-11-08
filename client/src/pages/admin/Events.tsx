import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Plus, Pencil, Trash2, Users, Calendar as CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Switch } from "@/components/ui/switch";
import { Link } from "wouter";

type Event = {
  id: number;
  title: string;
  description: string;
  photoUrl: string | null;
  startDate: string;
  endDate: string;
  isActive: boolean;
  requiresTelegramVerification: boolean;
  createdAt: string;
};

export default function AdminEvents() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    photoUrl: "",
    startDate: "",
    endDate: "",
    isActive: true,
    requiresTelegramVerification: true,
  });

  const { data: events = [], isLoading } = useQuery<Event[]>({
    queryKey: ["/api/admin/events"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/admin/events", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/events"] });
      setIsCreateDialogOpen(false);
      resetForm();
      toast({
        title: "Başarılı",
        description: "Etkinlik oluşturuldu",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Etkinlik oluşturulamadı",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof formData }) => {
      const res = await apiRequest("PATCH", `/api/admin/events/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/events"] });
      setIsEditDialogOpen(false);
      setSelectedEvent(null);
      resetForm();
      toast({
        title: "Başarılı",
        description: "Etkinlik güncellendi",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Etkinlik güncellenemedi",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/admin/events/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/events"] });
      toast({
        title: "Başarılı",
        description: "Etkinlik silindi",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Etkinlik silinemedi",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      photoUrl: "",
      startDate: "",
      endDate: "",
      isActive: true,
      requiresTelegramVerification: true,
    });
  };

  const handleCreate = () => {
    setIsCreateDialogOpen(true);
    resetForm();
  };

  const handleEdit = (event: Event) => {
    setSelectedEvent(event);
    setFormData({
      title: event.title,
      description: event.description,
      photoUrl: event.photoUrl || "",
      startDate: event.startDate ? new Date(event.startDate).toISOString().slice(0, 16) : "",
      endDate: event.endDate ? new Date(event.endDate).toISOString().slice(0, 16) : "",
      isActive: event.isActive,
      requiresTelegramVerification: event.requiresTelegramVerification,
    });
    setIsEditDialogOpen(true);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData({ ...formData, photoUrl: reader.result as string });
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = (id: number) => {
    if (window.confirm("Bu etkinliği silmek istediğinize emin misiniz?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleSubmitCreate = () => {
    if (!formData.title || !formData.description) {
      toast({
        title: "Hata",
        description: "Başlık ve açıklama zorunludur",
        variant: "destructive",
      });
      return;
    }
    createMutation.mutate(formData);
  };

  const handleSubmitEdit = () => {
    if (!formData.title || !formData.description) {
      toast({
        title: "Hata",
        description: "Başlık ve açıklama zorunludur",
        variant: "destructive",
      });
      return;
    }
    if (selectedEvent) {
      updateMutation.mutate({ id: selectedEvent.id, data: formData });
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-4 md:space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Etkinlik Yönetimi</h1>
          <p className="text-sm md:text-base text-muted-foreground">Kullanıcılar için etkinlik oluşturun</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-event">
          <Plus className="h-4 w-4 mr-2" />
          Yeni Etkinlik
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Etkinlikler</CardTitle>
          <CardDescription>Tüm etkinlikleri görüntüleyin ve yönetin</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Yükleniyor...</div>
          ) : events.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Henüz etkinlik oluşturulmamış
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Başlık</TableHead>
                    <TableHead>Başlangıç</TableHead>
                    <TableHead>Bitiş</TableHead>
                    <TableHead>Durum</TableHead>
                    <TableHead>Telegram</TableHead>
                    <TableHead className="text-right">İşlemler</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell className="font-medium">{event.title}</TableCell>
                      <TableCell className="text-sm">
                        {event.startDate ? format(new Date(event.startDate), "dd MMM yyyy HH:mm", { locale: tr }) : "-"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {event.endDate ? format(new Date(event.endDate), "dd MMM yyyy HH:mm", { locale: tr }) : "-"}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                            event.isActive
                              ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                              : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {event.isActive ? "Aktif" : "Pasif"}
                        </span>
                      </TableCell>
                      <TableCell>
                        {event.requiresTelegramVerification ? "Gerekli" : "Gerekli Değil"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/admin/etkinlikler/${event.id}/katilimcilar`}>
                            <Button
                              variant="outline"
                              size="sm"
                              data-testid={`button-view-participants-${event.id}`}
                            >
                              <Users className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(event)}
                            data-testid={`button-edit-event-${event.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(event.id)}
                            data-testid={`button-delete-event-${event.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Yeni Etkinlik Oluştur</DialogTitle>
            <DialogDescription>
              Kullanıcılar için yeni bir etkinlik oluşturun
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Başlık</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Örn: 10.000 TL Bonus Kazanma Şansı"
                data-testid="input-event-title"
              />
            </div>
            <div>
              <Label htmlFor="description">Açıklama</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Etkinlik detaylarını yazın..."
                rows={4}
                data-testid="input-event-description"
              />
            </div>
            <div>
              <Label htmlFor="photo">Fotoğraf (Opsiyonel)</Label>
              <Input
                id="photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                data-testid="input-event-photo"
              />
              {formData.photoUrl && (
                <div className="mt-2 w-full max-w-md">
                  <img
                    src={formData.photoUrl}
                    alt="Önizleme"
                    className="w-full h-48 object-contain rounded-md bg-muted"
                  />
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Başlangıç Tarihi (Opsiyonel)</Label>
                <Input
                  id="startDate"
                  type="datetime-local"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  data-testid="input-event-start-date"
                />
              </div>
              <div>
                <Label htmlFor="endDate">Bitiş Tarihi (Opsiyonel)</Label>
                <Input
                  id="endDate"
                  type="datetime-local"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  data-testid="input-event-end-date"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="isActive">Etkinlik Aktif</Label>
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                data-testid="switch-event-active"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="requiresTelegram">Telegram Doğrulaması Gerekli</Label>
              <Switch
                id="requiresTelegram"
                checked={formData.requiresTelegramVerification}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, requiresTelegramVerification: checked })
                }
                data-testid="switch-requires-telegram"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              İptal
            </Button>
            <Button
              onClick={handleSubmitCreate}
              disabled={createMutation.isPending}
              data-testid="button-submit-create-event"
            >
              {createMutation.isPending ? "Oluşturuluyor..." : "Oluştur"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Etkinliği Düzenle</DialogTitle>
            <DialogDescription>
              Etkinlik bilgilerini güncelleyin
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Başlık</Label>
              <Input
                id="edit-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                data-testid="input-edit-event-title"
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Açıklama</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                data-testid="input-edit-event-description"
              />
            </div>
            <div>
              <Label htmlFor="edit-photo">Fotoğraf (Opsiyonel)</Label>
              <Input
                id="edit-photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                data-testid="input-edit-event-photo"
              />
              {formData.photoUrl && (
                <div className="mt-2 w-full max-w-md">
                  <img
                    src={formData.photoUrl}
                    alt="Önizleme"
                    className="w-full h-48 object-contain rounded-md bg-muted"
                  />
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-startDate">Başlangıç Tarihi (Opsiyonel)</Label>
                <Input
                  id="edit-startDate"
                  type="datetime-local"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  data-testid="input-edit-event-start-date"
                />
              </div>
              <div>
                <Label htmlFor="edit-endDate">Bitiş Tarihi (Opsiyonel)</Label>
                <Input
                  id="edit-endDate"
                  type="datetime-local"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  data-testid="input-edit-event-end-date"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="edit-isActive">Etkinlik Aktif</Label>
              <Switch
                id="edit-isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                data-testid="switch-edit-event-active"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="edit-requiresTelegram">Telegram Doğrulaması Gerekli</Label>
              <Switch
                id="edit-requiresTelegram"
                checked={formData.requiresTelegramVerification}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, requiresTelegramVerification: checked })
                }
                data-testid="switch-edit-requires-telegram"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsEditDialogOpen(false);
                setSelectedEvent(null);
              }}
            >
              İptal
            </Button>
            <Button
              onClick={handleSubmitEdit}
              disabled={updateMutation.isPending}
              data-testid="button-submit-edit-event"
            >
              {updateMutation.isPending ? "Güncelleniyor..." : "Güncelle"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
