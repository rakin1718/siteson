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
import { Plus, Pencil, Trash2, CheckCircle2, XCircle } from "lucide-react";
import ImageUpload from "@/components/admin/ImageUpload";
import type { TicketCompany } from "@shared/schema";

export default function TicketCompaniesManagement() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<TicketCompany | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    logoUrl: "",
    contentImage: "",
    websiteUrl: "",
    ticketPrice: 500,
    status: "active",
    sortOrder: 0,
  });

  const { data: companies, isLoading } = useQuery<TicketCompany[]>({
    queryKey: ['/api/ticket-companies/all'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('POST', '/api/ticket-companies', data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Bilet firması oluşturuldu." });
      queryClient.invalidateQueries({ queryKey: ['/api/ticket-companies'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ticket-companies/all'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) =>
      await apiRequest('PATCH', `/api/ticket-companies/${id}`, data),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Bilet firması güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/ticket-companies'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ticket-companies/all'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => await apiRequest('DELETE', `/api/ticket-companies/${id}`, {}),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Bilet firması silindi." });
      queryClient.invalidateQueries({ queryKey: ['/api/ticket-companies'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ticket-companies/all'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      logoUrl: "",
      contentImage: "",
      websiteUrl: "",
      ticketPrice: 500,
      status: "active",
      sortOrder: 0,
    });
    setEditingCompany(null);
  };

  const handleCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleEdit = (company: TicketCompany) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      logoUrl: company.logoUrl || "",
      contentImage: company.contentImage || "",
      websiteUrl: company.websiteUrl || "",
      ticketPrice: company.ticketPrice || 500,
      status: company.status,
      sortOrder: company.sortOrder,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = {
      ...formData,
      sortOrder: Number(formData.sortOrder),
      ticketPrice: Number(formData.ticketPrice),
      websiteUrl: formData.websiteUrl || null,
      contentImage: formData.contentImage || null,
    };

    if (editingCompany) {
      updateMutation.mutate({ id: editingCompany.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: number) => {
    if (window.confirm("Bu firmayı silmek istediğinizden emin misiniz?")) {
      deleteMutation.mutate(id);
    }
  };

  const toggleStatus = (company: TicketCompany) => {
    const newStatus = company.status === 'active' ? 'inactive' : 'active';
    updateMutation.mutate({
      id: company.id,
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
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Bilet Firmaları</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">Bilet sistemi için firmaları yönetin</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-company">
          <Plus className="mr-2 h-4 w-4" />
          Yeni Bilet Firması
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Firmalar ({companies?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {companies && companies.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Sıra</TableHead>
                  <TableHead>Logo</TableHead>
                  <TableHead>Firma Adı</TableHead>
                  <TableHead>Website</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead className="text-right">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.map((company) => (
                  <TableRow key={company.id} data-testid={`row-company-${company.id}`}>
                    <TableCell className="font-medium">{company.sortOrder}</TableCell>
                    <TableCell>
                      {company.logoUrl && (
                        <img 
                          src={company.logoUrl} 
                          alt={company.name} 
                          className="h-12 w-12 object-contain"
                        />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{company.name}</TableCell>
                    <TableCell>
                      {company.websiteUrl ? (
                        <a 
                          href={company.websiteUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline text-sm"
                        >
                          {company.websiteUrl.substring(0, 30)}...
                        </a>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleStatus(company)}
                        className="gap-2"
                        data-testid={`button-toggle-status-${company.id}`}
                      >
                        {company.status === 'active' ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span className="text-green-600">Aktif</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" />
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
                          onClick={() => handleEdit(company)}
                          data-testid={`button-edit-${company.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(company.id)}
                          data-testid={`button-delete-${company.id}`}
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
              <p className="text-muted-foreground">Henüz firma bulunmamaktadır.</p>
              <Button onClick={handleCreate} className="mt-4" variant="outline">
                İlk Firmayı Ekle
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingCompany ? "Firma Düzenle" : "Yeni Firma"}</DialogTitle>
            <DialogDescription>
              Firma bilgilerini doldurun ve kaydedin.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Firma Adı *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Örn: Betboo"
                required
                data-testid="input-name"
              />
            </div>

            <div className="space-y-2">
              <Label>Firma Logosu *</Label>
              <ImageUpload
                value={formData.logoUrl}
                onChange={(url) => setFormData({ ...formData, logoUrl: url })}
                label="Logo yükle veya URL girin"
                required
                testId="company-logo"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="websiteUrl">Website URL</Label>
              <Input
                id="websiteUrl"
                value={formData.websiteUrl}
                onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                placeholder="https://example.com"
                data-testid="input-websiteUrl"
              />
            </div>

            <div className="space-y-2">
              <Label>İçerik Görseli (Logo altında tam boyut)</Label>
              <ImageUpload
                value={formData.contentImage}
                onChange={(url) => setFormData({ ...formData, contentImage: url })}
                label="İçerik görseli yükle veya URL girin"
                testId="company-content-image"
              />
              <p className="text-xs text-muted-foreground">Logo altında tam boyut gösterilecek</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ticketPrice">Bilet Fiyatı (₺) *</Label>
              <Input
                id="ticketPrice"
                type="number"
                value={formData.ticketPrice}
                onChange={(e) => setFormData({ ...formData, ticketPrice: parseInt(e.target.value) || 500 })}
                placeholder="500"
                required
                data-testid="input-ticketPrice"
              />
              <p className="text-xs text-muted-foreground">1 bilet için gerekli yatırım tutarı</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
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
