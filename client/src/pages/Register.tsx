import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { UserPlus, ArrowLeft, Radio } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [streamUrl, setStreamUrl] = useState("");

  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
    }
  }, []);

  const registerMutation = useMutation({
    mutationFn: async (data: any) => await apiRequest('POST', '/api/auth/register', data),
    onSuccess: (data: any) => {
      const pointsEarned = data.pointsEarned || 0;
      const message = pointsEarned > 0 
        ? `Kayıt tamamlandı! Yayın doğrulaması başarılı, ${pointsEarned} puan kazandınız!`
        : "Kayıt tamamlandı";
      toast({ 
        title: "Başarılı!", 
        description: message,
        duration: pointsEarned > 0 ? 6000 : 3000,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    registerMutation.mutate({ username, email, password, phone, firstName, lastName, streamUrl });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex items-center justify-center p-4">
      {/* Mobile-sized container */}
      <div className="w-full max-w-[420px] bg-background rounded-2xl shadow-2xl overflow-hidden my-8">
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
            <h1 className="text-base font-semibold">Kayıt Ol</h1>
            <div className="w-10" />
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="max-h-[calc(100vh-200px)] overflow-y-auto">
          <div className="p-6 space-y-5">
            {/* Icon */}
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <UserPlus className="h-8 w-8 text-primary" />
              </div>
            </div>

            {/* Welcome Text */}
            <div className="text-center space-y-1">
              <h2 className="text-xl font-bold">Hesap Oluştur</h2>
              <p className="text-sm text-muted-foreground">Hemen üye olun</p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="username" className="text-sm">Kullanıcı Adı *</Label>
                <Input
                  id="username"
                  placeholder="kullaniciadi"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="h-10"
                  style={{ fontSize: '16px' }}
                  data-testid="input-register-username"
                />
                <p className="text-xs text-muted-foreground">En az 3 karakter</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="firstName" className="text-sm">Ad</Label>
                  <Input
                    id="firstName"
                    placeholder="Adınız"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-10"
                    style={{ fontSize: '16px' }}
                    data-testid="input-register-firstname"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lastName" className="text-sm">Soyad</Label>
                  <Input
                    id="lastName"
                    placeholder="Soyadınız"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="h-10"
                    style={{ fontSize: '16px' }}
                    data-testid="input-register-lastname"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="ornek@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-10"
                  style={{ fontSize: '16px' }}
                  data-testid="input-register-email"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-sm">Telefon</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="05XX XXX XX XX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10"
                  style={{ fontSize: '16px' }}
                  data-testid="input-register-phone"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm">Şifre *</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-10"
                  style={{ fontSize: '16px' }}
                  data-testid="input-register-password"
                />
                <p className="text-xs text-muted-foreground">En az 6 karakter</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="streamUrl" className="flex items-center gap-2 text-sm">
                  <Radio className="h-3.5 w-3.5 text-primary" />
                  Yayın Linki
                </Label>
                <Input
                  id="streamUrl"
                  type="url"
                  placeholder="https://twitch.tv/yourname"
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  className="h-10"
                  style={{ fontSize: '16px' }}
                  data-testid="input-register-stream-url"
                />
                <Alert className="bg-primary/5 border-primary/20 py-2">
                  <Radio className="h-3.5 w-3.5 text-primary" />
                  <AlertDescription className="text-xs">
                    Yayıncıysanız linkinizi girin, puan kazanın!
                  </AlertDescription>
                </Alert>
              </div>

              <Button
                type="submit"
                className="w-full h-11 mt-4"
                disabled={registerMutation.isPending}
                data-testid="button-register-submit"
              >
                {registerMutation.isPending ? "Kayıt yapılıyor..." : "Kayıt Ol"}
              </Button>
            </form>

            {/* Login Link */}
            <div className="text-center pt-2 pb-3">
              <p className="text-sm text-muted-foreground">
                Hesabınız var mı?{" "}
                <button
                  className="text-primary font-semibold underline-offset-4 hover:underline cursor-pointer bg-transparent border-0 p-0"
                  onClick={() => setLocation("/giris")}
                  data-testid="link-to-login"
                >
                  Giriş Yap
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
