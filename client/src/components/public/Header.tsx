import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Menu, X, User, LogOut, Instagram, Youtube } from "lucide-react";
import { FaTelegram } from "react-icons/fa";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import ThemeToggle from "@/components/ThemeToggle";
import type { SiteSetting } from "@shared/schema";

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();
  const { user, isAuthenticated } = useAuth();

  const { data: siteSettings } = useQuery<SiteSetting[]>({
    queryKey: ['/api/site-settings'],
  });

  const logoUrl = siteSettings?.find(s => s.key === 'logoUrl')?.value;
  const telegramUrl = siteSettings?.find(s => s.key === 'telegramUrl')?.value;
  const instagramUrl = siteSettings?.find(s => s.key === 'instagramUrl')?.value;
  const youtubeUrl = siteSettings?.find(s => s.key === 'youtubeUrl')?.value;

  const navItems = [
    { href: "/", label: "Ana Sayfa" },
    { href: "/oyunlar", label: "Oyunlar" },
    { href: "/etkinlikler", label: "Etkinlikler" },
    { href: "/market", label: "Market" },
    { href: "/bilet-sistemi", label: "Bilet Sistemi" },
    { href: "/lider-tablosu", label: "Lider Tablosu" },
  ];

  if (isAuthenticated) {
    navItems.push({ href: "/profil", label: "Profil" });
  }

  if (user && (user.role === 'super_admin' || user.role === 'editor')) {
    navItems.push({ href: "/admin", label: "Admin Panel" });
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/">
            <div className="flex items-center cursor-pointer flex-shrink-0" data-testid="link-home">
              {logoUrl && (
                <img 
                  src={logoUrl} 
                  alt="Logo" 
                  className="h-12 w-auto object-contain max-w-[200px]"
                />
              )}
            </div>
          </Link>

          {/* Center Navigation + Social Media */}
          <div className="hidden md:flex items-center gap-6 flex-1 justify-center">
            <nav className="flex items-center space-x-6">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <span
                    className={`text-lg font-semibold transition-colors hover:text-primary cursor-pointer ${
                      location === item.href ? "text-primary" : "text-muted-foreground"
                    }`}
                    data-testid={`link-${item.label.toLowerCase().replace(" ", "-")}`}
                  >
                    {item.label}
                  </span>
                </Link>
              ))}
            </nav>
            
            {/* Social Media Icons */}
            <div className="flex items-center gap-3 ml-6">
              {telegramUrl && (
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover-elevate active-elevate-2 p-2.5 rounded-full bg-[#0088cc] text-white transition-all shadow-lg"
                  data-testid="link-telegram-header"
                  title="Telegram"
                >
                  <FaTelegram className="h-5 w-5" />
                </a>
              )}
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover-elevate active-elevate-2 p-2.5 rounded-full bg-gradient-to-br from-purple-600 to-pink-500 text-white transition-all shadow-lg"
                  data-testid="link-instagram-header"
                  title="Instagram"
                >
                  <Instagram className="h-5 w-5" />
                </a>
              )}
              {youtubeUrl && (
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover-elevate active-elevate-2 p-2.5 rounded-full bg-red-600 text-white transition-all shadow-lg"
                  data-testid="link-youtube-header"
                  title="YouTube"
                >
                  <Youtube className="h-5 w-5" />
                </a>
              )}
            </div>
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center space-x-2 flex-shrink-0">
            <ThemeToggle />
            {isAuthenticated ? (
              <div className="hidden md:flex items-center space-x-2">
                <div className="flex items-center space-x-2 px-3 py-1.5 rounded-md bg-card">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{user?.firstName || user?.email}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await fetch('/api/auth/logout', { method: 'POST' });
                    window.location.href = "/";
                  }}
                  data-testid="button-logout"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="hidden md:flex items-center space-x-2">
                <Link href="/giris">
                  <Button variant="outline" data-testid="button-login">
                    Giriş Yap
                  </Button>
                </Link>
                <Link href="/kayit">
                  <Button data-testid="button-register">
                    Kayıt Ol
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu */}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" data-testid="button-menu">
                  {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                <nav className="flex flex-col space-y-4 mt-8">
                  {navItems.map((item) => (
                    <Link key={item.href} href={item.href}>
                      <span
                        onClick={() => setIsOpen(false)}
                        className={`text-lg font-medium transition-colors hover:text-primary block py-2 cursor-pointer ${
                          location === item.href ? "text-primary" : "text-muted-foreground"
                        }`}
                        data-testid={`mobile-link-${item.label.toLowerCase().replace(" ", "-")}`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  ))}
                  <div className="border-t border-border pt-4 mt-4">
                    {isAuthenticated ? (
                      <>
                        <div className="flex items-center space-x-2 px-3 py-2 rounded-md bg-card mb-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">{user?.firstName || user?.email}</span>
                        </div>
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={async () => {
                            await fetch('/api/auth/logout', { method: 'POST' });
                            window.location.href = '/';
                          }}
                          data-testid="mobile-button-logout"
                        >
                          <LogOut className="h-4 w-4 mr-2" />
                          Çıkış Yap
                        </Button>
                      </>
                    ) : (
                      <Link href="/giris">
                        <Button
                          className="w-full"
                          onClick={() => setIsOpen(false)}
                          data-testid="mobile-button-login"
                        >
                          Giriş Yap
                        </Button>
                      </Link>
                    )}
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
