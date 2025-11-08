import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, ChevronRight } from "lucide-react";
import { format, isPast, isFuture } from "date-fns";
import { tr } from "date-fns/locale";
import Header from "@/components/public/Header";

type Event = {
  id: number;
  title: string;
  description: string;
  photoUrl: string | null;
  startDate: string;
  endDate: string;
  isActive: boolean;
  requiresTelegramVerification: boolean;
  createdAt: string;
};

export default function Events() {

  const { data: events = [], isLoading } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  const activeEvents = events.filter(event => event.isActive);
  const now = new Date();
  const upcomingEvents = activeEvents.filter(event => event.startDate && isFuture(new Date(event.startDate)));
  const ongoingEvents = activeEvents.filter(
    event => (!event.startDate || !isFuture(new Date(event.startDate))) && (!event.endDate || !isPast(new Date(event.endDate)))
  );
  const pastEvents = activeEvents.filter(event => event.endDate && isPast(new Date(event.endDate)));

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-6 md:py-12 max-w-6xl space-y-6 md:space-y-8">
        <div className="text-center space-y-2 md:space-y-4">
          <h1 className="text-3xl md:text-5xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Etkinlikler
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Aktif etkinliklere katılın, mesajınızı paylaşın ve kazanın!
          </p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Yükleniyor...</div>
        ) : activeEvents.length === 0 ? (
          <Card className="p-8 md:p-12">
            <div className="text-center space-y-4">
              <Calendar className="h-12 w-12 md:h-16 md:w-16 mx-auto text-muted-foreground" />
              <h2 className="text-lg md:text-2xl font-semibold">Henüz Etkinlik Yok</h2>
              <p className="text-sm md:text-base text-muted-foreground">
                Yakında yeni etkinlikler yayınlanacak, takipte kalın!
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-8 md:space-y-12">
            {/* Ongoing Events */}
            {ongoingEvents.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2">
                  <div className="w-2 h-2 md:w-3 md:h-3 rounded-full bg-green-500 animate-pulse" />
                  Devam Eden Etkinlikler
                </h2>
                <div className="grid gap-4 md:gap-6">
                  {ongoingEvents.map((event) => (
                    <EventCard key={event.id} event={event} status="ongoing" />
                  ))}
                </div>
              </section>
            )}

            {/* Upcoming Events */}
            {upcomingEvents.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2">
                  <Calendar className="h-5 w-5 md:h-6 md:w-6" />
                  Yaklaşan Etkinlikler
                </h2>
                <div className="grid gap-4 md:gap-6">
                  {upcomingEvents.map((event) => (
                    <EventCard key={event.id} event={event} status="upcoming" />
                  ))}
                </div>
              </section>
            )}

            {/* Past Events */}
            {pastEvents.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-5 w-5 md:h-6 md:w-6" />
                  Geçmiş Etkinlikler
                </h2>
                <div className="grid gap-4 md:gap-6">
                  {pastEvents.map((event) => (
                    <EventCard key={event.id} event={event} status="past" />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type EventCardProps = {
  event: Event;
  status: "ongoing" | "upcoming" | "past";
};

function EventCard({ event, status }: EventCardProps) {
  const statusColors = {
    ongoing: "border-green-500/30 shadow-green-500/20",
    upcoming: "border-blue-500/30 shadow-blue-500/20",
    past: "border-gray-500/20 opacity-60",
  };

  const statusBadge = {
    ongoing: (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs md:text-sm font-medium bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
        Devam Ediyor
      </span>
    ),
    upcoming: (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs md:text-sm font-medium bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
        Yakında
      </span>
    ),
    past: (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs md:text-sm font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
        Sona Erdi
      </span>
    ),
  };

  return (
    <Link href={`/etkinlikler/${event.id}`}>
      <Card
        className={`hover-elevate active-elevate-2 transition-all ${statusColors[status]} cursor-pointer`}
        data-testid={`card-event-${event.id}`}
      >
        <CardContent className="p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            {event.photoUrl && (
              <div className="w-full md:w-48 h-48 md:h-32 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                <img
                  src={event.photoUrl}
                  alt={event.title}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg md:text-2xl font-bold">{event.title}</h3>
                {statusBadge[status]}
              </div>
              <p className="text-sm md:text-base text-muted-foreground line-clamp-2">
                {event.description}
              </p>
              <div className="flex flex-col md:flex-row gap-2 md:gap-6 text-xs md:text-sm text-muted-foreground">
                {event.endDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Bitiş: {format(new Date(event.endDate), "dd MMM yyyy, HH:mm", { locale: tr })}
                    </span>
                  </div>
                )}
                {event.requiresTelegramVerification && (
                  <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                    <span className="text-xs font-medium">✓ Telegram Doğrulama Gerekli</span>
                  </div>
                )}
              </div>
            </div>
            {status !== "past" && (
              <Button
                variant="default"
                className="w-full md:w-auto"
                data-testid={`button-view-event-${event.id}`}
              >
                Detay Gör
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
