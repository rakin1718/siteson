import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Games from "@/pages/Games";
import DiceGame from "@/pages/games/DiceGame";
import MinesGame from "@/pages/games/MinesGame";
import BlackjackGame from "@/pages/games/BlackjackGame";
import AviatorGame from "@/pages/games/AviatorGame";
import WheelGame from "@/pages/games/WheelGame";
import TicketSystem from "@/pages/TicketSystem";
import Market from "@/pages/Market";
import Profile from "@/pages/Profile";
import Leaderboard from "@/pages/Leaderboard";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import AdminLogin from "@/pages/AdminLogin";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminLayout from "@/pages/admin/AdminLayout";
import Dashboard from "@/pages/admin/Dashboard";
import Analytics from "@/pages/admin/Analytics";
import CardsManagement from "@/pages/admin/CardsManagement";
import BannersManagement from "@/pages/admin/BannersManagement";
import SlidingBannersManagement from "@/pages/admin/SlidingBannersManagement";
import CompaniesManagement from "@/pages/admin/CompaniesManagement";
import TicketCompaniesManagement from "@/pages/admin/TicketCompaniesManagement";
import TicketApplications from "@/pages/admin/TicketApplications";
import TicketSettings from "@/pages/admin/TicketSettings";
import StreamingVerification from "@/pages/admin/StreamingVerification";
import Rewards from "@/pages/admin/Rewards";
import SocialMediaSettings from "@/pages/admin/SocialMediaSettings";
import SocialVerificationSettings from "@/pages/admin/SocialVerificationSettings";
import PendingVerifications from "@/pages/admin/PendingVerifications";
import Events from "@/pages/admin/Events";
import EventParticipants from "@/pages/admin/EventParticipants";
import GameSettings from "@/pages/admin/GameSettings";
import PublicEvents from "@/pages/Events";
import EventDetail from "@/pages/EventDetail";

function AdminRoutes() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <Switch>
          <Route path="/admin" component={Dashboard} />
          <Route path="/admin/analytics" component={Analytics} />
          <Route path="/admin/cards" component={CardsManagement} />
          <Route path="/admin/tickets" component={TicketApplications} />
          <Route path="/admin/banners" component={BannersManagement} />
          <Route path="/admin/sliding-banners" component={SlidingBannersManagement} />
          <Route path="/admin/companies" component={CompaniesManagement} />
          <Route path="/admin/ticket-companies" component={TicketCompaniesManagement} />
          <Route path="/admin/settings" component={TicketSettings} />
          <Route path="/admin/streaming-verification" component={StreamingVerification} />
          <Route path="/admin/rewards" component={Rewards} />
          <Route path="/admin/social-media" component={SocialMediaSettings} />
          <Route path="/admin/social-verification-settings" component={SocialVerificationSettings} />
          <Route path="/admin/pending-verifications" component={PendingVerifications} />
          <Route path="/admin/etkinlikler" component={Events} />
          <Route path="/admin/etkinlikler/:id/katilimcilar" component={EventParticipants} />
          <Route path="/admin/game-settings" component={GameSettings} />
          <Route component={NotFound} />
        </Switch>
      </AdminLayout>
    </ProtectedRoute>
  );
}

function Router() {
  const [location] = useLocation();
  const isAdminRoute = location.startsWith('/admin');

  if (isAdminRoute) {
    return <AdminRoutes />;
  }

  return (
    <Switch>
      {/* Public Routes */}
      <Route path="/" component={Home} />
      <Route path="/oyunlar" component={Games} />
      <Route path="/oyunlar/dice" component={DiceGame} />
      <Route path="/oyunlar/mines" component={MinesGame} />
      <Route path="/oyunlar/blackjack" component={BlackjackGame} />
      <Route path="/oyunlar/aviator" component={AviatorGame} />
      <Route path="/oyunlar/wheel" component={WheelGame} />
      <Route path="/bilet-sistemi" component={TicketSystem} />
      <Route path="/market" component={Market} />
      <Route path="/profil" component={Profile} />
      <Route path="/lider-tablosu" component={Leaderboard} />
      <Route path="/etkinlikler" component={PublicEvents} />
      <Route path="/etkinlikler/:id" component={EventDetail} />
      <Route path="/giris" component={Login} />
      <Route path="/kayit" component={Register} />
      <Route path="/admin-giris" component={AdminLogin} />

      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
