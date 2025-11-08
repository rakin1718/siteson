import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Dices, Loader2, Disc3, Spade, Plane, Bomb } from 'lucide-react';

interface GameSetting {
  id: number;
  gameType: string;
  gameName: string;
  rtpPercentage: number;
  minBet: number;
  maxBet: number;
  isActive: boolean;
  houseEdge: number;
  updatedAt: string;
}

const gameIcons: Record<string, typeof Dices> = {
  dice: Dices,
  wheel: Disc3,
  blackjack: Spade,
  aviator: Plane,
  mines: Bomb,
};

export default function GameSettings() {
  const { toast } = useToast();
  const [editingGame, setEditingGame] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<GameSetting>>({});

  const { data: settings, isLoading } = useQuery<GameSetting[]>({
    queryKey: ['/api/games/settings'],
  });

  const updateMutation = useMutation({
    mutationFn: async ({ gameType, data }: { gameType: string; data: Partial<GameSetting> }) => {
      const res = await apiRequest('PUT', `/api/games/${gameType}/settings`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/games/settings'] });
      toast({
        title: 'Başarılı',
        description: 'Oyun ayarları güncellendi',
      });
      setEditingGame(null);
    },
    onError: () => {
      toast({
        title: 'Hata',
        description: 'Oyun ayarları güncellenemedi',
        variant: 'destructive',
      });
    },
  });

  const handleEdit = (setting: GameSetting) => {
    setEditingGame(setting.gameType);
    setFormData(setting);
  };

  const handleSave = async () => {
    if (!editingGame) return;
    await updateMutation.mutateAsync({
      gameType: editingGame,
      data: formData,
    });
  };

  const handleCancel = () => {
    setEditingGame(null);
    setFormData({});
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96" data-testid="loading-game-settings">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold" data-testid="title-game-settings">Oyun Ayarları</h1>
        <p className="text-muted-foreground mt-2">
          Oyunların ödeme yüzdelerini, bahis limitlerini ve aktiflik durumlarını yönetin
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {settings?.map((setting) => {
          const Icon = gameIcons[setting.gameType] || Dices;
          const isEditing = editingGame === setting.gameType;

          return (
            <Card key={setting.id} data-testid={`card-game-${setting.gameType}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle data-testid={`text-game-name-${setting.gameType}`}>{setting.gameName}</CardTitle>
                      <CardDescription>{setting.gameType}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={isEditing ? formData.isActive : setting.isActive}
                      onCheckedChange={(checked) => {
                        if (isEditing) {
                          setFormData({ ...formData, isActive: checked });
                        } else {
                          setEditingGame(setting.gameType);
                          setFormData({ ...setting, isActive: checked });
                        }
                      }}
                      data-testid={`switch-active-${setting.gameType}`}
                    />
                    <span className="text-sm text-muted-foreground">
                      {(isEditing ? formData.isActive : setting.isActive) ? 'Aktif' : 'Pasif'}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label htmlFor={`odeme-yuzdesi-${setting.gameType}`}>
                      Ödeme Yüzdesi (%)
                    </Label>
                    <Input
                      id={`odeme-yuzdesi-${setting.gameType}`}
                      type="number"
                      min="50"
                      max="99"
                      value={isEditing ? formData.rtpPercentage : setting.rtpPercentage}
                      onChange={(e) => {
                        if (isEditing) {
                          setFormData({ ...formData, rtpPercentage: parseInt(e.target.value) });
                        } else {
                          handleEdit(setting);
                          setFormData({ ...setting, rtpPercentage: parseInt(e.target.value) });
                        }
                      }}
                      disabled={!isEditing}
                      data-testid={`input-odeme-yuzdesi-${setting.gameType}`}
                    />
                    <p className="text-xs text-muted-foreground">
                      Kasa avantajı: {100 - (isEditing ? formData.rtpPercentage || 95 : setting.rtpPercentage)}%
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`minBet-${setting.gameType}`}>
                        Min Bahis
                      </Label>
                      <Input
                        id={`minBet-${setting.gameType}`}
                        type="number"
                        min="1"
                        value={isEditing ? formData.minBet : setting.minBet}
                        onChange={(e) => {
                          if (isEditing) {
                            setFormData({ ...formData, minBet: parseInt(e.target.value) });
                          } else {
                            handleEdit(setting);
                            setFormData({ ...setting, minBet: parseInt(e.target.value) });
                          }
                        }}
                        disabled={!isEditing}
                        data-testid={`input-min-bet-${setting.gameType}`}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`maxBet-${setting.gameType}`}>
                        Max Bahis
                      </Label>
                      <Input
                        id={`maxBet-${setting.gameType}`}
                        type="number"
                        min="10"
                        value={isEditing ? formData.maxBet : setting.maxBet}
                        onChange={(e) => {
                          if (isEditing) {
                            setFormData({ ...formData, maxBet: parseInt(e.target.value) });
                          } else {
                            handleEdit(setting);
                            setFormData({ ...setting, maxBet: parseInt(e.target.value) });
                          }
                        }}
                        disabled={!isEditing}
                        data-testid={`input-max-bet-${setting.gameType}`}
                      />
                    </div>
                  </div>
                </div>

                {isEditing && (
                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={handleSave}
                      disabled={updateMutation.isPending}
                      className="flex-1"
                      data-testid={`button-save-${setting.gameType}`}
                    >
                      {updateMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Kaydediliyor...
                        </>
                      ) : (
                        'Kaydet'
                      )}
                    </Button>
                    <Button
                      onClick={handleCancel}
                      variant="outline"
                      className="flex-1"
                      data-testid={`button-cancel-${setting.gameType}`}
                    >
                      İptal
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
