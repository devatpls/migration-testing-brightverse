import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Coins, Trophy, Ticket, ArrowLeft, ArrowRight, Loader2, CheckCircle2, RefreshCw } from 'lucide-react';
import { BpIcon } from '@/components/BpIcon';
import { getGameGuide } from '@/components/tournament/gameGuideConfig';
import { GameGuideSections } from '@/components/tournament/GameGuideSections';
import { getJoinTournamentPolicyNotice } from '@/lib/tournamentPolicyCopy';
import { supabase } from '@/integrations/supabase/client';
import { RichTextDisplay } from '@/components/ui/RichTextDisplay';

interface Tournament {
  id: string;
  name: string;
  game: string;
  rules: string | null;
  entry_fee_aed: number;
  entry_fee_points: number;
}

interface JoinTournamentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tournament: Tournament;
  onJoin: (inGameUsername: string) => Promise<void>;
  isJoining: boolean;
  isStripeRedirecting?: boolean;
  awaitingPayment?: boolean;
  paymentSuccess?: boolean;
  onCancelPayment?: () => void;
}

export function JoinTournamentDialog({
  open,
  onOpenChange,
  tournament,
  onJoin,
  isJoining,
  isStripeRedirecting = false,
  awaitingPayment = false,
  paymentSuccess = false,
  onCancelPayment,
}: JoinTournamentDialogProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rulesAgreed, setRulesAgreed] = useState(false);
  const [guideAgreed, setGuideAgreed] = useState(false);
  const [inGameUsername, setInGameUsername] = useState('');
  const [ignConfirmed, setIgnConfirmed] = useState(false);

  // Pre-populate IGN from saved game IDs
  useEffect(() => {
    if (!open) return;
    const fetchSavedIGN = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('player_game_ids' as any)
        .select('in_game_username')
        .eq('user_id', user.id)
        .eq('game', tournament.game)
        .maybeSingle();
      if (data && (data as any).in_game_username) {
        setInGameUsername((data as any).in_game_username);
      }
    };
    fetchSavedIGN();
  }, [open, tournament.game]);

  const resetState = () => {
    setStep(1);
    setRulesAgreed(false);
    setGuideAgreed(false);
    setInGameUsername('');
    setIgnConfirmed(false);
  };

  const handleOpenChange = (v: boolean) => {
    if (!v) resetState();
    onOpenChange(v);
  };

  const handleJoin = async () => {
    if (!inGameUsername.trim()) return;
    // Upsert the IGN back so it's saved for next time
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('player_game_ids' as any).upsert(
        { user_id: user.id, game: tournament.game, in_game_username: inGameUsername.trim(), updated_at: new Date().toISOString() } as any,
        { onConflict: 'user_id,game' }
      );
    }
    // Don't resetState here — parent controls close/reset via paymentSuccess or dialog close
    await onJoin(inGameUsername.trim());
  };

  const guide = getGameGuide(tournament.game);

  const hasFeeAed = tournament.entry_fee_aed > 0;
  const hasFeePoints = tournament.entry_fee_points > 0;
  const isFree = !hasFeeAed && !hasFeePoints;

  const nonRefundableFeeNotice = getJoinTournamentPolicyNotice({
    entry_fee_points: tournament.entry_fee_points,
    entry_fee_aed: tournament.entry_fee_aed,
  });

  // Success screen
  if (paymentSuccess && open) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="flex max-h-[85vh] flex-col items-center justify-center overflow-hidden sm:max-w-md py-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="rounded-full bg-success/20 p-4">
              <CheckCircle2 className="h-12 w-12 text-success" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-wide">You're In!</h2>
            <p className="text-sm text-muted-foreground max-w-xs">
              You've been successfully registered for <span className="font-semibold text-foreground">{tournament.name}</span>. Good luck!
            </p>
            <Button variant="neon" size="sm" onClick={() => handleOpenChange(false)} className="mt-2">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Awaiting Stripe payment screen
  if (awaitingPayment && open) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="flex max-h-[85vh] flex-col items-center justify-center overflow-hidden sm:max-w-md py-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <h2 className="font-display text-xl font-bold tracking-wide">Waiting for Payment</h2>
            <p className="text-sm text-muted-foreground max-w-xs">
              Complete your payment in the new tab. This screen will update automatically once confirmed.
            </p>
            <p className="text-xs text-muted-foreground/60">Do not close this window.</p>
            <div className="flex items-center gap-3 mt-4">
              <Button variant="ghost" size="sm" onClick={onCancelPayment}>
                Cancel
              </Button>
              <Button variant="outline" size="sm" onClick={() => onJoin(inGameUsername.trim())}>
                <RefreshCw className="mr-1 h-3.5 w-3.5" /> Retry Payment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-4xl">
        <DialogHeader className="shrink-0">
          <DialogTitle className="font-display tracking-wide">
            Join {tournament.name}
          </DialogTitle>
          <DialogDescription>Step {step} of 3</DialogDescription>
        </DialogHeader>

        <Progress value={(step / 3) * 100} className="h-1.5 shrink-0" />

        {step === 1 && (
          <div className="space-y-4">
            <h3 className="font-display text-sm tracking-wide text-foreground">Tournament Rules</h3>
            <ScrollArea className="h-48 rounded-md border border-border/50 bg-muted/30 p-4">
              {tournament.rules ? (
                <RichTextDisplay content={tournament.rules} />
              ) : (
                <p className="text-sm italic text-muted-foreground">No specific rules for this tournament.</p>
              )}
            </ScrollArea>
            <div className="flex items-start gap-3">
              <Checkbox
                id="rules-agree"
                checked={rulesAgreed}
                onCheckedChange={(v) => setRulesAgreed(v === true)}
              />
              <Label htmlFor="rules-agree" className="cursor-pointer text-sm leading-tight">
                I have read and agree to the tournament rules
              </Label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
            <GameGuideSections guide={guide} game={tournament.game} compact />

            <div className="flex shrink-0 items-start gap-3 rounded-xl border border-border/50 bg-muted/20 p-3">
              <Checkbox
                id="guide-agree"
                checked={guideAgreed}
                onCheckedChange={(v) => setGuideAgreed(v === true)}
              />
              <Label htmlFor="guide-agree" className="cursor-pointer text-sm leading-tight">
                I understand that I must add my opponent first, follow the tournament rules when hosting, and join the correct invite or room if I am the invited player
              </Label>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            {tournament.game.toLowerCase().includes('valorant') ? (
              <div className="space-y-2">
                <Label className="text-sm font-semibold">
                  Riot ID <span className="text-destructive">*</span>
                </Label>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      id="riot-id"
                      placeholder="PlayerName"
                      value={inGameUsername.includes('#') ? inGameUsername.split('#')[0] : inGameUsername}
                      onChange={(e) => {
                        const tag = inGameUsername.includes('#') ? inGameUsername.split('#').slice(1).join('#') : '';
                        setInGameUsername(tag ? `${e.target.value}#${tag}` : e.target.value);
                      }}
                      maxLength={30}
                    />
                  </div>
                  <span className="pb-2 text-muted-foreground font-display text-lg">#</span>
                  <div className="w-28">
                    <Input
                      id="riot-tag"
                      placeholder="1234"
                      value={inGameUsername.includes('#') ? inGameUsername.split('#').slice(1).join('#') : ''}
                      onChange={(e) => {
                        const name = inGameUsername.includes('#') ? inGameUsername.split('#')[0] : inGameUsername;
                        const tag = e.target.value.replace(/^#/, '');
                        setInGameUsername(name ? `${name}#${tag}` : tag ? `#${tag}` : '');
                      }}
                      maxLength={10}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter your Riot ID (e.g. <span className="font-mono">Name#1234</span>). Your opponent will use this to add you.
                  {inGameUsername && ' Pre-filled from your saved Game IDs.'}
                </p>
              </div>
            ) : (
              <div>
                <Label htmlFor="in-game-username" className="text-sm font-semibold">
                  In-Game Username <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="in-game-username"
                  placeholder="Enter your in-game username"
                  value={inGameUsername}
                  onChange={(e) => setInGameUsername(e.target.value)}
                  maxLength={50}
                  className="mt-1.5"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  This is the name your opponent will use to find you in-game.
                  {inGameUsername && ' Pre-filled from your saved Game IDs.'}
                </p>
              </div>
            )}

            <div className="space-y-2 rounded-lg border border-border/50 bg-muted/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Entry Fee</p>
              {isFree && (
                <Badge variant="outline" className="border-success/50 text-success">
                  <Ticket className="mr-1 h-3 w-3" /> Free Entry
                </Badge>
              )}
              {hasFeeAed && (
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4 text-success" />
                  <span className="text-sm font-semibold">{tournament.entry_fee_aed} AED</span>
                  <span className="text-xs text-muted-foreground">(via Stripe)</span>
                </div>
              )}
              {hasFeePoints && (
                <div className="flex items-center gap-2">
                  <BpIcon size={16} />
                  <span className="text-sm font-semibold">{tournament.entry_fee_points} <BpIcon size={14} /> will be deducted</span>
                </div>
              )}
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/5 p-4">
              <Checkbox
                id="ign-confirm"
                checked={ignConfirmed}
                onCheckedChange={(v) => setIgnConfirmed(v === true)}
                className="mt-0.5"
              />
              <Label htmlFor="ign-confirm" className="cursor-pointer text-sm leading-snug">
                I confirm that <span className="font-display font-bold text-foreground">{inGameUsername.trim() || '—'}</span> is my correct in-game name for{' '}
                <span className="font-display font-bold text-foreground">{tournament.game}</span>. I understand entering the wrong name may result in disqualification with no refund.
              </Label>
            </div>

            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm font-medium text-foreground">{nonRefundableFeeNotice}</p>
            </div>
          </div>
        )}

        <div className="flex shrink-0 justify-between pt-2">
          {step > 1 ? (
            <Button variant="ghost" size="sm" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <Button
              size="sm"
              disabled={(step === 1 && !rulesAgreed) || (step === 2 && !guideAgreed)}
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
            >
              Next <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="neon"
              size="sm"
              disabled={!inGameUsername.trim() || !ignConfirmed || isJoining || isStripeRedirecting}
              onClick={handleJoin}
            >
              {(isJoining || isStripeRedirecting) ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              {isStripeRedirecting ? 'Redirecting to payment…' : hasFeeAed ? `Pay ${tournament.entry_fee_aed} AED & Join` : 'Join Tournament'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
