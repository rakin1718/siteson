import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { SiteSetting } from "@shared/schema";

export default function WelcomeDialog() {
  const [open, setOpen] = useState(false);

  const { data: siteSettings } = useQuery<SiteSetting[]>({
    queryKey: ['/api/site-settings'],
  });

  const welcomeImage = siteSettings?.find(s => s.key === 'welcomeBannerImage')?.value || "";
  const welcomeTitle = siteSettings?.find(s => s.key === 'welcomeBannerTitle')?.value || "Hoş Geldiniz!";
  const welcomeSubtitle = siteSettings?.find(s => s.key === 'welcomeBannerSubtitle')?.value || "En iyi bahis sitelerini keşfedin ve özel promosyonlardan yararlanın!";

  useEffect(() => {
    // Check if user has seen the welcome dialog before
    const hasSeenWelcome = localStorage.getItem('hasSeenWelcome');
    
    if (!hasSeenWelcome) {
      // Show dialog after a short delay
      const timer = setTimeout(() => {
        setOpen(true);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    localStorage.setItem('hasSeenWelcome', 'true');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl" data-testid="welcome-dialog">
        {welcomeImage && (
          <div className="w-full mb-4">
            <img 
              src={welcomeImage} 
              alt="Welcome banner" 
              className="w-full rounded-lg object-cover max-h-64"
            />
          </div>
        )}
        <DialogHeader>
          <DialogTitle className="text-3xl font-bold text-center">
            {welcomeTitle}
          </DialogTitle>
          <div className="text-center space-y-4 pt-4 text-sm text-muted-foreground">
            <p className="text-lg">
              {welcomeSubtitle}
            </p>
            <p className="text-base font-medium text-primary">
              Bilet sistemi ile kazanmaya başlayın!
            </p>
          </div>
        </DialogHeader>
        <div className="flex justify-center pt-4">
          <Button onClick={handleClose} size="lg" data-testid="button-welcome-close">
            Devam Et
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
