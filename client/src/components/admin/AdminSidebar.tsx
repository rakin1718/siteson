import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  CreditCard,
  Building2,
  Ticket,
  Settings,
  ImageIcon,
  LogOut,
  Radio,
  Gift,
  Share2,
  BarChart3,
  Film,
  Store,
  Users,
  Calendar,
  Dices,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

const menuItems = [
  {
    title: "Dashboard",
    path: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "Trafik İstatistikleri",
    path: "/admin/analytics",
    icon: BarChart3,
  },
  {
    title: "Kart Yönetimi",
    path: "/admin/cards",
    icon: CreditCard,
  },
  {
    title: "Banner Slider",
    path: "/admin/banners",
    icon: ImageIcon,
  },
  {
    title: "Kayan Banner",
    path: "/admin/sliding-banners",
    icon: Film,
  },
  {
    title: "Firma Yönetimi",
    path: "/admin/companies",
    icon: Building2,
  },
  {
    title: "Bilet Firmaları",
    path: "/admin/ticket-companies",
    icon: Store,
  },
  {
    title: "Bilet Başvuruları",
    path: "/admin/tickets",
    icon: Ticket,
  },
  {
    title: "Günlük Puan Sistemi",
    path: "/admin/streaming-verification",
    icon: Radio,
  },
  {
    title: "Market Yönetimi",
    path: "/admin/rewards",
    icon: Gift,
  },
  {
    title: "Etkinlik Yönetimi",
    path: "/admin/etkinlikler",
    icon: Calendar,
  },
  {
    title: "Oyun Ayarları",
    path: "/admin/game-settings",
    icon: Dices,
  },
  {
    title: "Bilet Ayarları",
    path: "/admin/settings",
    icon: Settings,
  },
  {
    title: "Site Ayarları",
    path: "/admin/social-media",
    icon: Share2,
  },
  {
    title: "Sosyal Medya Doğrulama",
    path: "/admin/social-verification-settings",
    icon: Users,
  },
  {
    title: "Bekleyen Doğrulamalar",
    path: "/admin/pending-verifications",
    icon: Ticket,
  },
];

export default function AdminSidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <span className="text-white font-bold text-lg">A</span>
          </div>
          <div>
            <h2 className="text-sm font-semibold">Admin Panel</h2>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Yönetim</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.path}
                  >
                    <Link href={item.path} data-testid={`link-admin-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div className="space-y-2">
          <Link href="/">
            <Button variant="outline" size="sm" className="w-full justify-start" data-testid="button-admin-to-home">
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Ana Sayfaya Dön
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              window.location.href = '/';
            }}
            data-testid="button-admin-logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Çıkış Yap
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
