import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { LogIn, ArrowLeft } from "lucide-react";

export default function Login() {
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
    onSuccess: () => {
      toast({ title: "Başarılı!", description: "Giriş yapıldı" });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      setLocation("/");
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
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex items-center justify-center p-4">
      {/* Mobile-sized container */}
      <div className="w-full max-w-[420px] bg-background rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-card border-b border-border">
          <div className="flex items-center justify-between px-4 py-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLocation("/")}
              data-testid="button-back"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-base font-semibold">Giriş Yap</h1>
            <div className="w-10" />
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Icon */}
          <div className="flex justify-center pt-2">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <LogIn className="h-8 w-8 text-primary" />
            </div>
          </div>

          {/* Welcome Text */}
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold">Hoş Geldiniz</h2>
            <p className="text-sm text-muted-foreground">Hesabınıza giriş yapın</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm">E-posta veya Kullanıcı Adı</Label>
              <Input
                id="email"
                type="text"
                placeholder="ornek@email.com veya kullaniciadi"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 text-base"
                style={{ fontSize: '16px' }}
                data-testid="input-login-email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm">Şifre</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11 text-base"
                style={{ fontSize: '16px' }}
                data-testid="input-login-password"
              />
            </div>

            <Button
              type="submit"
              className="w-full h-11 mt-2"
              disabled={loginMutation.isPending}
              data-testid="button-login-submit"
            >
              {loginMutation.isPending ? "Giriş yapılıyor..." : "Giriş Yap"}
            </Button>
          </form>

          {/* Register Link */}
          <div className="text-center pt-2 pb-2">
            <p className="text-sm text-muted-foreground">
              Hesabınız yok mu?{" "}
              <button
                className="text-primary font-semibold underline-offset-4 hover:underline cursor-pointer bg-transparent border-0 p-0"
                onClick={() => setLocation("/kayit")}
                data-testid="link-to-register"
              >
                Kayıt Ol
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
