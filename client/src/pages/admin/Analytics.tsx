import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Eye, MousePointerClick, TrendingUp } from "lucide-react";

type Period = 'day' | 'week' | 'month' | 'custom' | 'all';

interface AnalyticsOverview {
  pageViews: number;
  totalPageViews: number;
  totalCardClicks: number;
}

interface CardClickStat {
  cardId: number;
  cardTitle: string;
  cardSubtitle: string | null;
  clicks: number;
}

export default function Analytics() {
  const [period, setPeriod] = useState<Period>('week');
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();

  const handleStartDateChange = (date: Date | undefined) => {
    setStartDate(date);
    if (date && endDate && date > endDate) {
      setEndDate(undefined);
    }
  };

  const buildQueryUrl = (endpoint: string) => {
    if (period === 'custom' && startDate && endDate) {
      const params = new URLSearchParams({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });
      return `${endpoint}?${params.toString()}`;
    }
    return `${endpoint}?period=${period}`;
  };

  const { data: overview, isLoading: overviewLoading } = useQuery<AnalyticsOverview>({
    queryKey: [buildQueryUrl('/api/analytics/overview'), period, startDate, endDate],
    enabled: period !== 'custom' || (!!startDate && !!endDate),
  });

  const { data: cardStats, isLoading: statsLoading } = useQuery<CardClickStat[]>({
    queryKey: [buildQueryUrl('/api/analytics/card-clicks'), period, startDate, endDate],
    enabled: period !== 'custom' || (!!startDate && !!endDate),
  });

  const periodLabels: Record<Period, string> = {
    day: 'Bugün',
    week: 'Son 7 Gün',
    month: 'Son 30 Gün',
    custom: 'Özel Tarih',
    all: 'Tüm Zamanlar',
  };

  const getDisplayLabel = () => {
    if (period === 'custom' && startDate && endDate) {
      return `${format(startDate, 'dd MMMM yyyy', { locale: tr })} - ${format(endDate, 'dd MMMM yyyy', { locale: tr })}`;
    }
    return periodLabels[period];
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground" data-testid="text-analytics-title">
              Trafik İstatistikleri
            </h1>
            <p className="text-muted-foreground mt-2">
              Site trafiği ve kart tıklama analizi
            </p>
          </div>
          <Select value={period} onValueChange={(value) => setPeriod(value as Period)}>
            <SelectTrigger className="w-[180px]" data-testid="select-period">
              <SelectValue placeholder="Zaman aralığı seç" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Bugün</SelectItem>
              <SelectItem value="week">Son 7 Gün</SelectItem>
              <SelectItem value="month">Son 30 Gün</SelectItem>
              <SelectItem value="custom">Özel Tarih</SelectItem>
              <SelectItem value="all">Tüm Zamanlar</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Başlangıç:</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-[240px] justify-start text-left font-normal"
                    data-testid="button-start-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, 'dd MMMM yyyy', { locale: tr }) : "Tarih seçin"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={handleStartDateChange}
                    locale={tr}
                    disabled={(date) => date > new Date() || (endDate ? date > endDate : false)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Bitiş:</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-[240px] justify-start text-left font-normal"
                    data-testid="button-end-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, 'dd MMMM yyyy', { locale: tr }) : "Tarih seçin"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    locale={tr}
                    disabled={(date) => date > new Date() || (startDate ? date < startDate : false)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover-elevate transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-1">
            <CardTitle className="text-sm font-medium">
              Sayfa Görüntüleme ({getDisplayLabel()})
            </CardTitle>
            <Eye className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {overviewLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold" data-testid="text-page-views-count">
                {overview?.pageViews.toLocaleString() || 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="hover-elevate transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-1">
            <CardTitle className="text-sm font-medium">
              Toplam Sayfa Görüntüleme
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            {overviewLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold" data-testid="text-total-page-views">
                {overview?.totalPageViews.toLocaleString() || 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="hover-elevate transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-1">
            <CardTitle className="text-sm font-medium">
              Toplam Kart Tıklaması
            </CardTitle>
            <MousePointerClick className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            {overviewLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold" data-testid="text-total-card-clicks">
                {overview?.totalCardClicks.toLocaleString() || 0}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kart Tıklama İstatistikleri</CardTitle>
          <CardDescription>
            {getDisplayLabel()} içinde kartlara yapılan tıklamalar
          </CardDescription>
        </CardHeader>
        <CardContent>
          {statsLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : cardStats && cardStats.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sıra</TableHead>
                  <TableHead>Kart Başlığı</TableHead>
                  <TableHead>Alt Başlık</TableHead>
                  <TableHead className="text-right">Tıklama Sayısı</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cardStats.map((stat, index) => (
                  <TableRow key={stat.cardId} data-testid={`row-card-stat-${stat.cardId}`}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-medium">{stat.cardTitle}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {stat.cardSubtitle || '-'}
                    </TableCell>
                    <TableCell className="text-right font-bold text-primary">
                      {stat.clicks.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {getDisplayLabel()} içinde henüz tıklama verisi bulunmamaktadır.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
