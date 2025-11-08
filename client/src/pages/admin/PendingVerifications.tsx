import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Clock, CheckCircle, XCircle, Trash2 } from "lucide-react";
import { FaYoutube, FaInstagram, FaTelegram } from "react-icons/fa";
import { useState } from "react";
import type { SocialVerification } from "@shared/schema";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";

export default function PendingVerifications() {
  const { toast } = useToast();
  const [rejectionReason, setRejectionReason] = useState<Record<number, string>>({});

  const { data: verifications, isLoading } = useQuery<SocialVerification[]>({
    queryKey: ['/api/admin/social-verifications/pending'],
  });

  const approveMutation = useMutation({
    mutationFn: async (id: number) =>
      await apiRequest('PATCH', `/api/admin/social-verifications/${id}`, { status: 'approved' }),
    onSuccess: () => {
      toast({
        title: "Başarılı!",
        description: "Doğrulama onaylandı ve kullanıcı puan kazandı",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/social-verifications/pending'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason: string }) =>
      await apiRequest('PATCH', `/api/admin/social-verifications/${id}`, { 
        status: 'rejected', 
        rejectionReason: reason 
      }),
    onSuccess: () => {
      toast({
        title: "Başarılı!",
        description: "Doğrulama reddedildi",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/social-verifications/pending'] });
      setRejectionReason({});
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) =>
      await apiRequest('DELETE', `/api/admin/social-verifications/${id}`, {}),
    onSuccess: () => {
      toast({
        title: "Başarılı!",
        description: "Doğrulama kalıcı olarak silindi",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/social-verifications/pending'] });
    },
    onError: (error: Error) => {
      toast({ title: "Hata", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Yükleniyor...</div>
      </div>
    );
  }

  const pendingVerifications = verifications?.filter(v => v.status === 'pending') || [];

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2 md:gap-3">
          <Clock className="h-6 w-6 md:h-8 md:w-8 text-primary" />
          Bekleyen Sosyal Medya Doğrulamaları
        </h1>
        <p className="text-muted-foreground mt-2">
          Telegram, YouTube ve Instagram doğrulama başvurularını onaylayın veya reddedin
        </p>
      </div>

      {pendingVerifications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Clock className="h-16 w-16 mx-auto text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-xl font-semibold mb-2">Bekleyen Doğrulama Yok</h3>
            <p className="text-muted-foreground">
              Onay bekleyen sosyal medya doğrulama başvurusu bulunmuyor
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {pendingVerifications.map((verification) => (
            <Card key={verification.id} style={{ borderRadius: '32px' }}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {verification.platform === 'telegram' ? (
                      <FaTelegram className="h-8 w-8 text-blue-500" />
                    ) : verification.platform === 'youtube' ? (
                      <FaYoutube className="h-8 w-8 text-red-600" />
                    ) : (
                      <FaInstagram className="h-8 w-8 text-pink-600" />
                    )}
                    <div>
                      <CardTitle className="capitalize">{verification.platform} Doğrulaması</CardTitle>
                      <CardDescription>
                        Kullanıcı: {(verification as any).userEmail || 'Bilinmiyor'}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-100">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm font-semibold">Beklemede</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted p-4 rounded-lg">
                  <Label className="text-xs text-muted-foreground mb-1">
                    {verification.platform === 'telegram' ? 'Telegram Kullanıcı Adı' : 
                     verification.platform === 'youtube' ? 'Kanal URL' : 'Kullanıcı Adı'}
                  </Label>
                  <p className="font-medium break-all">
                    {verification.platformUsername}
                  </p>
                </div>

                <div className="bg-muted p-4 rounded-lg">
                  <Label className="text-xs text-muted-foreground mb-1">
                    Başvuru Tarihi
                  </Label>
                  <p className="font-medium">
                    {verification.createdAt ? new Date(verification.createdAt).toLocaleDateString('tr-TR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : 'Bilinmiyor'}
                  </p>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex gap-3">
                    <Button
                      className="flex-1"
                      variant="default"
                      onClick={() => approveMutation.mutate(verification.id)}
                      disabled={approveMutation.isPending || rejectMutation.isPending || deleteMutation.isPending}
                      data-testid={`button-approve-${verification.id}`}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Onayla
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          className="flex-1"
                          variant="destructive"
                          disabled={approveMutation.isPending || rejectMutation.isPending || deleteMutation.isPending}
                          data-testid={`button-reject-${verification.id}`}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Reddet
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Doğrulamayı Reddet</AlertDialogTitle>
                          <AlertDialogDescription>
                            Kullanıcıya gösterilecek red nedeni (opsiyonel):
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <Textarea
                          placeholder="Red nedeni..."
                          value={rejectionReason[verification.id] || ''}
                          onChange={(e) => setRejectionReason({
                            ...rejectionReason,
                            [verification.id]: e.target.value
                          })}
                          rows={3}
                        />
                        <AlertDialogFooter>
                          <AlertDialogCancel>İptal</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => rejectMutation.mutate({
                              id: verification.id,
                              reason: rejectionReason[verification.id] || ''
                            })}
                          >
                            Reddet
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        className="w-full"
                        variant="outline"
                        disabled={approveMutation.isPending || rejectMutation.isPending || deleteMutation.isPending}
                        data-testid={`button-delete-${verification.id}`}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Kalıcı Olarak Sil
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Doğrulamayı Sil</AlertDialogTitle>
                        <AlertDialogDescription>
                          Bu doğrulama kaydı kalıcı olarak silinecek. Bu işlem geri alınamaz. Emin misiniz?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>İptal</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMutation.mutate(verification.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Sil
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
