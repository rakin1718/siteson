import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Copy, Check } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { useState } from "react";

type EventParticipation = {
  id: number;
  eventId: number;
  userId: string;
  message: string;
  createdAt: string;
  username: string | null;
  userEmail: string;
  telegramUsername: string | null;
};

type EventDetail = {
  id: number;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  requiresTelegramVerification: boolean;
  participations: EventParticipation[];
};

export default function EventParticipants() {
  const { id } = useParams();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: event, isLoading } = useQuery<EventDetail>({
    queryKey: ["/api/events", id],
  });

  const handleCopyUsernames = () => {
    if (!event || !event.participations || event.participations.length === 0) {
      toast({
        title: "Hata",
        description: "Kopyalanacak mesaj yok",
        variant: "destructive",
      });
      return;
    }

    const messages = event.participations
      .map((p) => p.message)
      .filter((message) => message)
      .join("\n");

    navigator.clipboard.writeText(messages).then(() => {
      setCopied(true);
      toast({
        title: "Başarılı",
        description: `${event.participations.length} mesaj kopyalandı`,
      });
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-6 max-w-7xl mx-auto">
        <div className="text-center py-8 text-muted-foreground">Yükleniyor...</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="p-4 md:p-6 max-w-7xl mx-auto">
        <div className="text-center py-8 text-muted-foreground">Etkinlik bulunamadı</div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-4 md:space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
        <div className="space-y-2">
          <Link href="/admin/etkinlikler">
            <Button variant="ghost" size="sm" data-testid="button-back-to-events">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Etkinliklere Dön
            </Button>
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold">{event.title}</h1>
          <p className="text-sm md:text-base text-muted-foreground">{event.description}</p>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Başlangıç: {format(new Date(event.startDate), "dd MMM yyyy HH:mm", { locale: tr })}</span>
            <span>Bitiş: {format(new Date(event.endDate), "dd MMM yyyy HH:mm", { locale: tr })}</span>
          </div>
        </div>
        <Button
          onClick={handleCopyUsernames}
          disabled={!event.participations || event.participations.length === 0}
          data-testid="button-copy-usernames"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Kopyalandı
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 mr-2" />
              Tüm Mesajları Kopyala
            </>
          )}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Katılımcılar ({event.participations?.length || 0})</CardTitle>
          <CardDescription>
            Etkinliğe katılan kullanıcılar ve mesajları
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!event.participations || event.participations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Henüz katılımcı yok
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kullanıcı Adı</TableHead>
                    <TableHead>Telegram</TableHead>
                    <TableHead>Mesaj</TableHead>
                    <TableHead>Katılım Tarihi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {event.participations.map((participation) => (
                    <TableRow key={participation.id}>
                      <TableCell className="font-medium">
                        {participation.username || participation.userEmail}
                      </TableCell>
                      <TableCell>
                        {participation.telegramUsername ? (
                          <span className="text-sm font-medium">
                            @{participation.telegramUsername}
                          </span>
                        ) : event.requiresTelegramVerification ? (
                          <span className="text-xs text-muted-foreground">-</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-md">
                        <div className="text-sm break-words">{participation.message}</div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {format(new Date(participation.createdAt), "dd MMM yyyy HH:mm", { locale: tr })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
