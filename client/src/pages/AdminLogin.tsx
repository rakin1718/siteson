import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Shield } from "lucide-react";

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
    }
  }, []);

  const loginMutation = useMutation({
    mutationFn: async (data: { email: string; password: string }) =>
      await apiRequest('POST', '/api/auth/login', data),
    onSuccess: (response: any) => {
      const role = response.user?.role;
      if (role !== 'super_admin' && role !== 'editor') {
        toast({ 
          title: "Yetkisiz Erişim", 
          description: "Admin paneline erişim yetkiniz yok",
          variant: "destructive" 
        });
        return;
      }
      toast({ title: "Başarılı!", description: "Admin girişi yapıldı" });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      setLocation("/admin");
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ email, password });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-600 via-red-600 to-purple-700 p-4">
      <Card className="w-full max-w-md border-2">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <Shield className="h-16 w-16 text-primary" />
          </div>
          <CardTitle className="text-3xl text-center font-bold">Admin Girişi</CardTitle>
          <CardDescription className="text-center">
            Yönetici paneline erişim için giriş yapın
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Admin Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-admin-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Şifre</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="input-admin-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={loginMutation.isPending}
              data-testid="button-admin-login-submit"
            >
              {loginMutation.isPending ? "Giriş yapılıyor..." : "Admin Girişi"}
            </Button>
          </form>
          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">Normal kullanıcı mısınız? </span>
            <Button
              variant="ghost"
              className="p-0 h-auto font-normal underline"
              onClick={() => setLocation("/giris")}
              data-testid="link-to-user-login"
            >
              Buradan giriş yapın
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
