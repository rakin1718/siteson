import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Header from "@/components/public/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { TicketCompany, TicketSetting } from "@shared/schema";
import { Ticket, CheckCircle2 } from "lucide-react";

export default function TicketSystem() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
    }
  }, []);
  const [selectedCompany, setSelectedCompany] = useState<TicketCompany | null>(null);
  const [username, setUsername] = useState("");
  const [investmentAmount, setInvestmentAmount] = useState("");

  const { data: companies, isLoading: companiesLoading } = useQuery<TicketCompany[]>({
    queryKey: ['/api/ticket-companies'],
  });

  const { data: ticketSettings } = useQuery<TicketSetting>({
    queryKey: ['/api/ticket-settings'],
  });

  const createApplicationMutation = useMutation({
    mutationFn: async (data: { ticketCompanyId: number; username: string; investmentAmount: number; ticketCount: number }) => {
      return await apiRequest('POST', '/api/ticket-applications', data);
    },
    onSuccess: () => {
      toast({
        title: "Başarılı!",
        description: "Bilet başvurunuz alındı. Admin onayı bekleniyor.",
      });
      setSelectedCompany(null);
      setUsername("");
      setInvestmentAmount("");
      queryClient.invalidateQueries({ queryKey: ['/api/ticket-applications'] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Yetkisiz İşlem",
          description: "Bilet başvurusu yapmak için giriş yapmalısınız.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/giris";
        }, 500);
        return;
      }
      toast({
        title: "Hata",
        description: error.message || "Başvuru gönderilemedi. Lütfen tekrar deneyin.",
        variant: "destructive",
      });
    },
  });

  const minimumInvestment = ticketSettings?.minimumInvestment || 100;
  
  const getTicketPrice = () => {
    if (selectedCompany?.ticketPrice) {
      return selectedCompany.ticketPrice;
    }
    return ticketSettings?.ticketPrice || 500;
  };

  const ticketPrice = getTicketPrice();
  const infoMessage = selectedCompany 
    ? `${selectedCompany.name} - 1 Bilet = ${ticketPrice}₺` 
    : ticketSettings?.infoMessage || `1 Bilet = 500₺`;

  const calculateTickets = (amount: number) => {
    if (amount < minimumInvestment) return 0;
    return Math.floor(amount / ticketPrice);
  };

  const calculatedTickets = investmentAmount ? calculateTickets(parseInt(investmentAmount)) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast({
        title: "Giriş Gerekli",
        description: "Bilet başvurusu yapmak için giriş yapmalısınız.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/giris";
      }, 500);
      return;
    }

    if (!selectedCompany || !username || !investmentAmount) {
      toast({
        title: "Eksik Bilgi",
        description: "Lütfen tüm alanları doldurun.",
        variant: "destructive",
      });
      return;
    }

    const amount = parseInt(investmentAmount);
    if (amount < minimumInvestment) {
      toast({
        title: "Yetersiz Tutar",
        description: `Minimum yatırım tutarı ${minimumInvestment}₺'dir.`,
        variant: "destructive",
      });
      return;
    }

    createApplicationMutation.mutate({
      ticketCompanyId: selectedCompany.id,
      username,
      investmentAmount: amount,
      ticketCount: calculatedTickets,
    });
  };

  const activeCompanies = companies?.filter(c => c.status === 'active').sort((a, b) => a.sortOrder - b.sortOrder) || [];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-16 container mx-auto px-4 py-12">
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-16">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="text-center mb-8 md:mb-12">
            <div className="flex items-center justify-center mb-4">
              <Ticket className="h-12 w-12 text-primary" />
            </div>
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-2">
              Bilet Sistemi
            </h1>
            <p className="text-base md:text-lg text-muted-foreground">
              Yatırım yapın, bilet kazanın!
            </p>
            <div className="mt-4 inline-block px-6 py-3 bg-accent/20 rounded-lg">
              <p className="text-sm font-semibold text-accent-foreground">
                {infoMessage}
              </p>
            </div>
          </div>

          {!selectedCompany ? (
            <div>
              <h2 className="text-xl font-semibold mb-6 text-center">Firma Seçin</h2>
              {companiesLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                  {[...Array(8)].map((_, i) => (
                    <Skeleton key={i} className="h-32 rounded-xl" />
                  ))}
                </div>
              ) : activeCompanies.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6" data-testid="companies-grid">
                  {activeCompanies.map((company) => (
                    <Card
                      key={company.id}
                      className="cursor-pointer hover-elevate active-elevate-2 transition-all hover:shadow-lg"
                      onClick={() => setSelectedCompany(company)}
                      data-testid={`company-card-${company.id}`}
                    >
                      <CardContent className="p-6 flex flex-col items-center justify-center min-h-[140px]">
                        {company.logoUrl && (
                          <img
                            src={company.logoUrl}
                            alt={company.name}
                            className="max-h-16 max-w-full object-contain mb-2"
                            data-testid={`company-logo-${company.id}`}
                          />
                        )}
                        <h3 className="text-sm font-semibold text-center mt-2" data-testid={`company-name-${company.id}`}>
                          {company.name}
                        </h3>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <p className="text-muted-foreground text-lg">
                    Şu anda aktif firma bulunmamaktadır.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-md mx-auto">
              <Card>
                <CardHeader>
                  {selectedCompany.logoUrl && (
                    <div className="flex items-center justify-center mb-4">
                      <img
                        src={selectedCompany.logoUrl}
                        alt={selectedCompany.name}
                        className="max-h-20 max-w-full object-contain"
                      />
                    </div>
                  )}
                  <CardTitle className="text-center" data-testid="selected-company-name">
                    {selectedCompany.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="username">Kullanıcı Adınız</Label>
                      <Input
                        id="username"
                        type="text"
                        placeholder="Kullanıcı adınızı girin"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        data-testid="input-username"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="investment">Yatırım Tutarı (₺)</Label>
                      <Input
                        id="investment"
                        type="number"
                        placeholder="Yatırım tutarını girin"
                        value={investmentAmount}
                        onChange={(e) => setInvestmentAmount(e.target.value)}
                        min={minimumInvestment}
                        required
                        data-testid="input-investment"
                      />
                      <p className="text-xs text-muted-foreground">
                        Minimum yatırım: {minimumInvestment}₺
                      </p>
                    </div>

                    {calculatedTickets > 0 && (
                      <div className="p-4 bg-primary/10 rounded-lg border-2 border-primary">
                        <div className="flex items-center justify-center space-x-2">
                          <CheckCircle2 className="h-6 w-6 text-primary" />
                          <div>
                            <p className="text-sm text-muted-foreground">Kazanacağınız Bilet</p>
                            <p className="text-2xl font-bold text-primary" data-testid="text-calculated-tickets">
                              {calculatedTickets} Bilet
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          setSelectedCompany(null);
                          setUsername("");
                          setInvestmentAmount("");
                        }}
                        data-testid="button-cancel"
                      >
                        İptal
                      </Button>
                      <Button
                        type="submit"
                        className="flex-1"
                        disabled={createApplicationMutation.isPending}
                        data-testid="button-submit-application"
                      >
                        {createApplicationMutation.isPending ? "Gönderiliyor..." : "Başvuru Gönder"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-8 mt-16">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Bahis Platformu. Tüm hakları saklıdır.
          </p>
        </div>
      </footer>
    </div>
  );
}
