import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CreditCard, Building2, Ticket, CheckCircle2, Clock, XCircle } from "lucide-react";
import type { Card as CardType, Company, TicketApplication } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Yetkisiz Erişim",
        description: "Admin paneline erişmek için giriş yapmalısınız.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/giris";
      }, 500);
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: cards, isLoading: cardsLoading } = useQuery<CardType[]>({
    queryKey: ['/api/cards/all'],
  });

  const { data: companies, isLoading: companiesLoading } = useQuery<Company[]>({
    queryKey: ['/api/companies/all'],
  });

  const { data: applications, isLoading: applicationsLoading } = useQuery<TicketApplication[]>({
    queryKey: ['/api/admin/ticket-applications'],
  });

  const stats = [
    {
      title: "Toplam Kart",
      value: cards?.length || 0,
      icon: CreditCard,
      color: "text-primary",
      loading: cardsLoading,
    },
    {
      title: "Yayında",
      value: cards?.filter(c => c.status === 'published').length || 0,
      icon: CheckCircle2,
      color: "text-secondary",
      loading: cardsLoading,
    },
    {
      title: "Aktif Firma",
      value: companies?.filter(c => c.status === 'active').length || 0,
      icon: Building2,
      color: "text-accent",
      loading: companiesLoading,
    },
    {
      title: "Bekleyen Başvuru",
      value: applications?.filter(a => a.status === 'pending').length || 0,
      icon: Clock,
      color: "text-muted-foreground",
      loading: applicationsLoading,
    },
  ];

  const recentApplications = applications?.slice(0, 5) || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Skeleton className="h-32 w-32 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm md:text-base text-muted-foreground mt-2">Sistem istatistikleri ve özet bilgiler</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <Card key={stat.title} className="hover-elevate transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-1">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              {stat.loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stat.value}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Applications */}
      <Card>
        <CardHeader>
          <CardTitle>Son Bilet Başvuruları</CardTitle>
        </CardHeader>
        <CardContent>
          {applicationsLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : recentApplications.length > 0 ? (
            <div className="space-y-2">
              {recentApplications.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between p-3 bg-card rounded-lg border border-border hover-elevate"
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <p className="font-medium">#{app.id}</p>
                      <span className="text-sm text-muted-foreground">
                        {app.username}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Tutar: {app.investmentAmount}₺ • Bilet: {app.ticketCount}
                    </p>
                  </div>
                  <div>
                    {app.status === 'pending' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        <Clock className="h-3 w-3 mr-1" />
                        Beklemede
                      </span>
                    )}
                    {app.status === 'approved' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Onaylandı
                      </span>
                    )}
                    {app.status === 'rejected' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        <XCircle className="h-3 w-3 mr-1" />
                        Reddedildi
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              Henüz başvuru bulunmamaktadır.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kart İstatistikleri</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Yayında:</span>
                <span className="font-medium">{cards?.filter(c => c.status === 'published').length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taslak:</span>
                <span className="font-medium">{cards?.filter(c => c.status === 'draft').length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gizli:</span>
                <span className="font-medium">{cards?.filter(c => c.status === 'hidden').length || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Firma Durumu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Aktif:</span>
                <span className="font-medium">{companies?.filter(c => c.status === 'active').length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pasif:</span>
                <span className="font-medium">{companies?.filter(c => c.status === 'inactive').length || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Başvuru Durumu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Beklemede:</span>
                <span className="font-medium">{applications?.filter(a => a.status === 'pending').length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Onaylandı:</span>
                <span className="font-medium">{applications?.filter(a => a.status === 'approved').length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Reddedildi:</span>
                <span className="font-medium">{applications?.filter(a => a.status === 'rejected').length || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
