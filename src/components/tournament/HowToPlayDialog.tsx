import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { CircleAlert } from 'lucide-react';
import { getGameGuide, VALORANT_GUIDES_BY_PLATFORM } from '@/components/tournament/gameGuideConfig';
import { GameGuideSections } from '@/components/tournament/GameGuideSections';
import { PlatformLogo, normalizePlatform } from '@/components/platform/PlatformLogo';
import { cn } from '@/lib/utils';

interface HowToPlayDialogProps {
  game: string;
  platform?: string | null;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'icon';
  className?: string;
}

const VALORANT_PLATFORMS: Array<'PC' | 'PlayStation' | 'Xbox'> = ['PC', 'PlayStation', 'Xbox'];

export function HowToPlayDialog({ game, platform, className }: HowToPlayDialogProps) {
  const [open, setOpen] = useState(false);
  const isValorant = game.toLowerCase().includes('valorant');
  const normalizedPlatform = normalizePlatform(platform);
  const isCrossplatform = isValorant && normalizedPlatform === 'Crossplatform';

  const [selectedPlatform, setSelectedPlatform] = useState<'PC' | 'PlayStation' | 'Xbox'>('PC');

  const guide = useMemo(() => {
    if (isCrossplatform) {
      return VALORANT_GUIDES_BY_PLATFORM[selectedPlatform];
    }
    return getGameGuide(game, platform ?? undefined);
  }, [game, platform, isCrossplatform, selectedPlatform]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className={`flex flex-row justify-center items-center gap-[5px] w-[351px] h-[30px] bg-black border border-white rounded-[10px] px-[5px] py-[5px] cursor-pointer hover:bg-white/10 transition-colors ${className ?? ''}`}
        >
          <CircleAlert className="w-5 h-5 text-white fill-white stroke-black" />
          <span className="font-body font-bold text-sm leading-[18px] text-white">How to Play</span>
        </button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-4xl">
        <DialogHeader className="shrink-0">
          <DialogTitle className="font-display tracking-wide">How to play {game}</DialogTitle>
        </DialogHeader>

        {isCrossplatform && (
          <div className="shrink-0 rounded-xl border border-border/60 bg-muted/20 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Choose your platform
            </p>
            <div className="flex flex-wrap gap-2">
              {VALORANT_PLATFORMS.map((p) => {
                const active = p === selectedPlatform;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedPlatform(p)}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary/15 text-foreground'
                        : 'border-border/60 bg-background/40 text-muted-foreground hover:bg-muted/30 hover:text-foreground'
                    )}
                  >
                    <PlatformLogo platform={p} size="lg" />
                    <span>{p}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <GameGuideSections guide={guide} game={game} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
