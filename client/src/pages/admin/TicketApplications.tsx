import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle2, XCircle, Clock, Trash2, Building2, Ticket } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface TicketApplicationWithRelations {
  id: number;
  username: string;
  investmentAmount: number;
  ticketCount: number;
  status: string;
  createdAt: string;
  ticketCompany: {
    id: number;
    name: string;
    logoUrl: string;
  };
  user: {
    email: string;
  };
}

// Bilet Numaraları Dialog Component
function TicketNumbersDialog({ applicationId }: { applicationId: number }) {
  const { data: ticketNumbers, isLoading } = useQuery<any[]>({
    queryKey: ['/api/admin/ticket-numbers', applicationId],
  });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Ticket className="h-4 w-4" />
          Bilet Numaraları
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bilet Numaraları</DialogTitle>
          <DialogDescription>
            Bu başvuruya ait tüm bilet numaraları
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : ticketNumbers && ticketNumbers.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {ticketNumbers.map((tn: any) => (
                <div
                  key={tn.id}
                  className="px-4 py-2 bg-primary/10 rounded-lg font-mono text-center text-lg font-bold"
                >
                  {tn.ticketNumber}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              Henüz bilet numarası oluşturulmamış
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TicketApplications() {
  const { toast } = useToast();
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | 'all'>('all');

  const { data: applications, isLoading } = useQuery<TicketApplicationWithRelations[]>({
    queryKey: ['/api/admin/ticket-applications'],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) =>
      await apiRequest('PATCH', `/api/admin/ticket-applications/${id}`, { status }),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Başvuru durumu güncellendi." });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ticket-applications'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) =>
      await apiRequest('DELETE', `/api/admin/ticket-applications/${id}`, {}),
    onSuccess: () => {
      toast({ title: "Başarılı", description: "Başvuru silindi." });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ticket-applications'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const handleApprove = (id: number) => {
    updateStatusMutation.mutate({ id, status: 'approved' });
  };

  const handleReject = (id: number) => {
    updateStatusMutation.mutate({ id, status: 'rejected' });
  };

  const handleDelete = (id: number) => {
    if (confirm("Bu başvuruyu silmek istediğinizden emin misiniz?")) {
      deleteMutation.mutate(id);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Group applications by company
  const companiesMap = new Map<number, { name: string; logoUrl: string; applications: TicketApplicationWithRelations[] }>();
  
  applications?.forEach(app => {
    if (!companiesMap.has(app.ticketCompany.id)) {
      companiesMap.set(app.ticketCompany.id, {
        name: app.ticketCompany.name,
        logoUrl: app.ticketCompany.logoUrl,
        applications: []
      });
    }
    companiesMap.get(app.ticketCompany.id)!.applications.push(app);
  });

  const companies = Array.from(companiesMap.entries()).map(([id, data]) => ({ id, ...data }));

  const filteredApplications = selectedCompanyId === 'all' 
    ? applications 
    : applications?.filter(a => a.ticketCompany.id === selectedCompanyId);

  const stats = {
    total: filteredApplications?.length || 0,
    pending: filteredApplications?.filter(a => a.status === 'pending').length || 0,
    approved: filteredApplications?.filter(a => a.status === 'approved').length || 0,
    rejected: filteredApplications?.filter(a => a.status === 'rejected').length || 0,
    totalInvestment: filteredApplications?.reduce((sum, a) => sum + a.investmentAmount, 0) || 0,
    totalTickets: filteredApplications?.filter(a => a.status === 'approved').reduce((sum, a) => sum + a.ticketCount, 0) || 0,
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
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Bilet Başvuruları</h1>
        <p className="text-sm md:text-base text-muted-foreground mt-2">Kullanıcı başvurularını firmaya göre yönetin</p>
      </div>

      {/* Company Filter Tabs */}
      <Tabs value={selectedCompanyId.toString()} onValueChange={(v) => setSelectedCompanyId(v === 'all' ? 'all' : parseInt(v))}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="all" data-testid="tab-all-companies">
            <Building2 className="h-4 w-4 mr-2" />
            Tüm Firmalar ({applications?.length || 0})
          </TabsTrigger>
          {companies.map(company => (
            <TabsTrigger key={company.id} value={company.id.toString()} data-testid={`tab-company-${company.id}`}>
              <img src={company.logoUrl} alt={company.name} className="h-4 w-4 mr-2 rounded" />
              {company.name} ({company.applications.length})
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedCompanyId.toString()} className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground mb-1">Toplam Başvuru</div>
                <div className="text-2xl font-bold">{stats.total}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground mb-1">Beklemede</div>
                <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground mb-1">Onaylandı</div>
                <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground mb-1">Reddedildi</div>
                <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground mb-1">Toplam Yatırım</div>
                <div className="text-xl font-bold">{stats.totalInvestment.toLocaleString('tr-TR')}₺</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground mb-1">Verilen Bilet</div>
                <div className="text-2xl font-bold text-primary">{stats.totalTickets}</div>
              </CardContent>
            </Card>
          </div>

          {/* Applications Table */}
          <Card>
            <CardContent className="p-0">
              {filteredApplications && filteredApplications.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Firma</TableHead>
                        <TableHead>Kullanıcı</TableHead>
                        <TableHead>Username</TableHead>
                        <TableHead>Yatırım</TableHead>
                        <TableHead>Bilet</TableHead>
                        <TableHead>Durum</TableHead>
                        <TableHead>Tarih</TableHead>
                        <TableHead className="text-right">İşlemler</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredApplications.map((app) => (
                        <TableRow key={app.id} data-testid={`row-application-${app.id}`}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <img src={app.ticketCompany.logoUrl} alt={app.ticketCompany.name} className="h-8 w-8 rounded" />
                              <span className="font-medium">{app.ticketCompany.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{app.user.email}</TableCell>
                          <TableCell className="font-medium">{app.username}</TableCell>
                          <TableCell className="font-semibold">{app.investmentAmount.toLocaleString('tr-TR')}₺</TableCell>
                          <TableCell className="font-semibold text-primary">{app.ticketCount} bilet</TableCell>
                          <TableCell>
                            {app.status === 'pending' && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                <Clock className="h-3 w-3" />
                                Beklemede
                              </span>
                            )}
                            {app.status === 'approved' && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <CheckCircle2 className="h-3 w-3" />
                                Onaylandı
                              </span>
                            )}
                            {app.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                <XCircle className="h-3 w-3" />
                                Reddedildi
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{formatDate(app.createdAt)}</TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-2">
                              {app.status === 'pending' && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="default"
                                    onClick={() => handleApprove(app.id)}
                                    disabled={updateStatusMutation.isPending}
                                    data-testid={`button-approve-${app.id}`}
                                  >
                                    <CheckCircle2 className="h-4 w-4 mr-1" />
                                    Onayla
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => handleReject(app.id)}
                                    disabled={updateStatusMutation.isPending}
                                    data-testid={`button-reject-${app.id}`}
                                  >
                                    <XCircle className="h-4 w-4 mr-1" />
                                    Reddet
                                  </Button>
                                </>
                              )}
                              {app.status === 'approved' && (
                                <TicketNumbersDialog applicationId={app.id} />
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(app.id)}
                                disabled={deleteMutation.isPending}
                                data-testid={`button-delete-${app.id}`}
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
              ) : (
                <div className="text-center py-16">
                  <p className="text-muted-foreground">Henüz başvuru bulunmamaktadır.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
