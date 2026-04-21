import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { CoverCropDialog, type CoverCrops } from '@/components/tournament/CoverCropDialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAdminTournamentActions } from '@/hooks/useAdminTournamentActions';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { RichTextDisplay } from '@/components/ui/RichTextDisplay';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Trophy, Users, Calendar, Gamepad2, ArrowLeft, ChevronLeft,
  UserPlus, UserMinus, Loader2, FileText, Medal, Coins, Ticket, UserCheck, Clock,
  Play, Flag, Trash2, XCircle, RefreshCw, Shield, Pencil, ImagePlus, Archive, PlayCircle, Banknote, Image as ImageIcon
} from 'lucide-react';
import { useCountdown } from '@/hooks/useCountdown';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { MatchCard } from '@/components/tournament/MatchCard';
import { ParticipantsList } from '@/components/tournament/ParticipantsList';
import { BracketView } from '@/components/tournament/BracketView';
import { JoinTournamentDialog } from '@/components/tournament/JoinTournamentDialog';
import { HowToPlayDialog } from '@/components/tournament/HowToPlayDialog';
import { PlatformLogo } from '@/components/platform/PlatformLogo';
import gameFc25 from '@/assets/game-fc25.jpg';
import gameFc26 from '@/assets/game-fc26.webp';
import gameTekken from '@/assets/cover-tekken8.webp';
import gameValorant from '@/assets/cover-valorant.webp';
import { getLeaveTournamentPolicyNotice } from '@/lib/tournamentPolicyCopy';
import { BpIcon } from '@/components/BpIcon';
import iconTrophy from '@/assets/icon-trophy.svg';
import iconClock from '@/assets/icon-clock.svg';
import iconUsers from '@/assets/icon-users.svg';
import badge1st from '@/assets/badge-1st.png';
import badge2nd from '@/assets/badge-2nd.png';
import badge3rd from '@/assets/badge-3rd.png';
import iconPrizePool from '@/assets/icon-prize-pool.png';
import {
  DEFAULT_GAME_RULES,
  GAME_DEFAULT_DURATION,
  GAME_PLATFORMS,
  SUPPORTED_GAMES,
} from '@/lib/gameRuleTemplates';

interface GameRuleTemplateRow {
  game: string;
  rules: string;
}

interface Tournament {
  id: string;
  name: string;
  description: string | null;
  game: string;
  platform?: string | null;
  rules: string | null;
  tournament_type: string;
  status: string;
  max_participants: number | null;
  start_date: string | null;
  created_at: string;
  cover_image_url: string | null;
  points_per_match_win: number;
  points_per_tournament_win: number;
  prize_1st_points: number | null;
  prize_1st_aed: number | null;
  prize_2nd_points: number | null;
  prize_2nd_aed: number | null;
  prize_3rd_points: number | null;
  prize_3rd_aed: number | null;
  match_duration_minutes: number;
  result_submission_minutes: number;
  entry_fee_points: number;
  entry_fee_aed: number;
  check_in_minutes: number;
}

interface Participant {
  id: string;
  user_id: string;
  seed: number | null;
  checked_in: boolean | null;
  disqualified?: boolean;
  in_game_username: string | null;
  profiles: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

interface Match {
  id: string;
  round: number;
  match_number: number | null;
  player1_id: string | null;
  player2_id: string | null;
  winner_id: string | null;
  player1_score: number | null;
  player2_score: number | null;
  status: string;
  proof_image_url: string | null;
  proof_uploaded_by: string | null;
  scheduled_at: string | null;
}

const GAME_IMAGES: Record<string, string> = {
  "EA SPORTS FC™ 25": gameFc25,
  "EA SPORTS FC 25":  gameFc25,
  "EA SPORTS FC™ 26": gameFc26,
  "EA SPORTS FC 26":  gameFc26,
  "Tekken 8":         gameTekken,
  "Valorant 1v1":     gameValorant,
  "Valorant":         gameValorant,
};

function getGameImage(game: string): string {
  if (GAME_IMAGES[game]) return GAME_IMAGES[game];
  const lower = game.toLowerCase();
  if (lower.includes('fc') || lower.includes('football') || lower.includes('soccer')) return gameFc25;
  if (lower.includes('tekken')) return gameTekken;
  if (lower.includes('valorant')) return gameValorant;
  return gameFc25;
}

const statusColors: Record<string, string> = {
  draft:     'bg-muted text-muted-foreground',
  open:      'bg-success/20 text-success border border-success/40',
  started:   'bg-warning/20 text-warning border border-warning/40',
  finalized: 'bg-primary/20 text-primary border border-primary/40',
  cancelled: 'bg-destructive/20 text-destructive border border-destructive/40',
  archived:  'bg-muted/50 text-muted-foreground border border-border/40',
};

const statusLabels: Record<string, string> = {
  draft:     'Draft',
  open:      'Open for Registration',
  started:   'In Progress',
  finalized: 'Completed',
  cancelled: 'Cancelled',
  archived:  'Archived',
};

interface PrizeRowProps {
  rank: string;
  rankLabel: string;
  medal: string;
  points: number | null;
  aed: number | null;
  showPoints: boolean;
  showAed: boolean;
}

function PrizeRow({ rank, rankLabel, medal, points, aed, showPoints, showAed }: PrizeRowProps) {
  const hasPoints = points && points > 0;
  const hasAed = aed && aed > 0;
  if (!hasPoints && !hasAed) return null;

  return (
    <div className="flex items-center py-3 border-b border-border/30 last:border-0">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <span className="text-2xl">{medal}</span>
        <div>
          <p className="font-display text-sm tracking-wide">{rankLabel}</p>
          <p className="text-xs text-muted-foreground">{rank}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {showPoints && (
          <div className="w-28 flex justify-end">
            {hasPoints ? (
              <div className="flex items-center gap-1.5 bg-primary/10 border border-primary/30 rounded-lg px-3 py-1.5">
                <Trophy className="h-3.5 w-3.5 text-primary" />
                <span className="text-sm font-semibold text-primary">{points.toLocaleString()} <BpIcon size={14} /></span>
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">—</span>
            )}
          </div>
        )}
        {showAed && (
          <div className="w-24 flex justify-end">
            {hasAed ? (
              <div className="flex items-center gap-1.5 bg-success/10 border border-success/30 rounded-lg px-3 py-1.5">
                <Coins className="h-3.5 w-3.5 text-success" />
                <span className="text-sm font-semibold text-success">{aed} AED</span>
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">—</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TournamentDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin, isBanned } = useAuth();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [isStripeRedirecting, setIsStripeRedirecting] = useState(false);
  const [awaitingPayment, setAwaitingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [isSaving, setIsSaving] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [defaultRulesByGame, setDefaultRulesByGame] = useState<Record<string, string>>({});
  const [editCropDialogOpen, setEditCropDialogOpen] = useState(false);
  const [editCoverCrops, setEditCoverCrops] = useState<CoverCrops | null>(null);
  const [isLoadingRuleTemplates, setIsLoadingRuleTemplates] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    rules: '',
    game: '',
    max_participants: 16,
    start_date: '',
    start_time: '18:00',
    match_duration_minutes: 30,
    result_submission_minutes: 30,
    check_in_minutes: 30,
    entry_fee_points: 0,
    entry_fee_aed: 0,
    points_per_match_win: 10,
    points_per_tournament_win: 100,
    prize_1st_points: 0,
    prize_1st_aed: 0,
    prize_2nd_points: 0,
    prize_2nd_aed: 0,
    prize_3rd_points: 0,
    prize_3rd_aed: 0,
  });

  const openEditDialog = () => {
    if (!tournament) return;
    const sd = tournament.start_date ? new Date(tournament.start_date) : null;
    setEditForm({
      name: tournament.name,
      description: tournament.description || '',
      rules: tournament.rules || '',
      game: tournament.game,
      max_participants: tournament.max_participants ?? 16,
      start_date: sd ? sd.toISOString().split('T')[0] : '',
      start_time: sd ? sd.toTimeString().slice(0, 5) : '18:00',
      match_duration_minutes: tournament.match_duration_minutes,
      result_submission_minutes: tournament.result_submission_minutes,
      check_in_minutes: tournament.check_in_minutes,
      entry_fee_points: tournament.entry_fee_points,
      entry_fee_aed: tournament.entry_fee_aed,
      points_per_match_win: tournament.points_per_match_win,
      points_per_tournament_win: tournament.points_per_tournament_win,
      prize_1st_points: tournament.prize_1st_points ?? 0,
      prize_1st_aed: tournament.prize_1st_aed ?? 0,
      prize_2nd_points: tournament.prize_2nd_points ?? 0,
      prize_2nd_aed: tournament.prize_2nd_aed ?? 0,
      prize_3rd_points: tournament.prize_3rd_points ?? 0,
      prize_3rd_aed: tournament.prize_3rd_aed ?? 0,
    });
    setCoverFile(null);
    setCoverPreview(tournament.cover_image_url || null);
    setEditDialogOpen(true);
  };

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be under 10MB');
      return;
    }
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const fetchGameRuleTemplates = async () => {
    setIsLoadingRuleTemplates(true);
    const { data, error } = await supabase
      .from('game_rule_templates')
      .select('game, rules');

    if (error) {
      toast.error('Failed to fetch default rules');
      setDefaultRulesByGame(DEFAULT_GAME_RULES);
      setIsLoadingRuleTemplates(false);
      return;
    }

    const nextRules = { ...DEFAULT_GAME_RULES } as Record<string, string>;
    (data as GameRuleTemplateRow[] | null)?.forEach((template) => {
      nextRules[template.game] = template.rules;
    });

    setDefaultRulesByGame(nextRules);
    setIsLoadingRuleTemplates(false);
  };

  const handleLoadDefaultRules = () => {
    setEditForm((prev) => ({
      ...prev,
      rules: defaultRulesByGame[prev.game] ?? DEFAULT_GAME_RULES[prev.game as keyof typeof DEFAULT_GAME_RULES] ?? '',
    }));
  };

  const handleSaveEdit = async () => {
    if (!tournament || !editForm.name.trim()) {
      toast.error('Tournament name is required');
      return;
    }
    // Prize validation: 1st > 2nd >= 3rd
    const has1stPts = editForm.prize_1st_points > 0;
    const has1stAed = editForm.prize_1st_aed > 0;
    if ((has1stPts && editForm.prize_2nd_points >= editForm.prize_1st_points) ||
        (has1stAed && editForm.prize_2nd_aed >= editForm.prize_1st_aed)) {
      toast.error('2nd place prize must be less than 1st place prize');
      return;
    }
    if ((editForm.prize_2nd_points > 0 && editForm.prize_3rd_points / 2 > editForm.prize_2nd_points) ||
        (editForm.prize_2nd_aed > 0 && editForm.prize_3rd_aed / 2 > editForm.prize_2nd_aed)) {
      toast.error('3rd–4th place prize per player must not exceed 2nd place prize');
      return;
    }
    setIsSaving(true);
    try {
      let startDateIso: string | null = null;
      if (editForm.start_date) {
        const dt = new Date(`${editForm.start_date}T${editForm.start_time || '00:00'}`);
        startDateIso = dt.toISOString();
      }

      let coverImageUrl = tournament.cover_image_url;
      if (coverFile) {
        setIsUploadingCover(true);
        const fileExt = coverFile.name.split('.').pop();
        const filePath = `${tournament.id}/cover.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('tournament-covers')
          .upload(filePath, coverFile, { upsert: true });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage
          .from('tournament-covers')
          .getPublicUrl(filePath);
        coverImageUrl = urlData.publicUrl;
        setIsUploadingCover(false);
      }

      const { error } = await supabase
        .from('tournaments')
        .update({
          name: editForm.name.trim(),
          description: editForm.description.trim() || null,
          rules: editForm.rules.trim() || null,
          game: editForm.game,
          platform: GAME_PLATFORMS[editForm.game as keyof typeof GAME_PLATFORMS] || 'PlayStation',
          max_participants: editForm.max_participants,
          start_date: startDateIso,
          match_duration_minutes: editForm.match_duration_minutes,
          result_submission_minutes: editForm.result_submission_minutes,
          check_in_minutes: editForm.check_in_minutes,
          entry_fee_points: editForm.entry_fee_points,
          entry_fee_aed: editForm.entry_fee_aed,
          points_per_match_win: editForm.points_per_match_win,
          points_per_tournament_win: editForm.points_per_tournament_win,
          prize_1st_points: editForm.prize_1st_points,
          prize_1st_aed: editForm.prize_1st_aed,
          prize_2nd_points: editForm.prize_2nd_points,
          prize_2nd_aed: editForm.prize_2nd_aed,
          prize_3rd_points: editForm.prize_3rd_points,
          prize_3rd_aed: editForm.prize_3rd_aed,
          cover_image_url: coverImageUrl,
          cover_crops: editCoverCrops || (tournament as any).cover_crops || null,
      } as any)
        .eq('id', tournament.id);
      if (error) throw error;

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'EDITED',
        performed_by: user!.id,
        metadata: { edited_fields: Object.keys(editForm) },
      });

      toast.success('Tournament updated!');
      setEditDialogOpen(false);
      fetchTournamentData();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to update tournament');
    } finally {
      setIsSaving(false);
    }
  };

  const {
    actionLoading,
    confirmAction,
    executeConfirmedAction,
    dismissConfirmAction,
    handleOpenRegistration,
    handleStartTournament,
    handleFinalizeTournament,
    handleCancelTournament,
    handleRearrangeBrackets,
    handleDeleteTournament,
    handleDisqualifyPlayer,
    handleResolveMatchWinner,
    handleDoubleDisqualify,
    handleArchiveTournament,
  } = useAdminTournamentActions({
    userId: user?.id,
    onSuccess: () => {
      fetchTournamentData();
    },
  });

  const isParticipant = participants.some(p => p.user_id === user?.id);
  const currentParticipant = participants.find(p => p.user_id === user?.id);
  const isCheckedIn = currentParticipant?.checked_in === true;
  const canJoin = tournament?.status === 'open' && 
    user && 
    !isParticipant && 
    (tournament.max_participants === null || participants.length < tournament.max_participants);
  const canLeave = tournament?.status === 'open' && isParticipant;
  const leaveTournamentDescription = (() => {
    if (!tournament) return 'You will lose your spot in this tournament.';

    return getLeaveTournamentPolicyNotice({
      entry_fee_points: tournament.entry_fee_points,
      entry_fee_aed: tournament.entry_fee_aed,
    });
  })();

  // Check-in window: available check_in_minutes before start_date
  const checkInOpen = (() => {
    if (!tournament || tournament.status !== 'open' || !tournament.start_date) return false;
    const startDate = new Date(tournament.start_date);
    const checkInStart = new Date(startDate.getTime() - (tournament.check_in_minutes || 30) * 60 * 1000);
    const now = new Date();
    return now >= checkInStart && now <= startDate;
  })();
  const canCheckIn = checkInOpen && isParticipant && !isCheckedIn;

  const hasPrizes = tournament && (
    (tournament.prize_1st_points && tournament.prize_1st_points > 0) ||
    (tournament.prize_1st_aed && tournament.prize_1st_aed > 0) ||
    (tournament.prize_2nd_points && tournament.prize_2nd_points > 0) ||
    (tournament.prize_2nd_aed && tournament.prize_2nd_aed > 0) ||
    (tournament.prize_3rd_points && tournament.prize_3rd_points > 0) ||
    (tournament.prize_3rd_aed && tournament.prize_3rd_aed > 0)
  );

  useEffect(() => {
    if (id) fetchTournamentData();
  }, [id]);

  useEffect(() => {
    if (isAdmin) {
      fetchGameRuleTemplates();
    }
  }, [isAdmin]);

  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    if (paymentStatus === 'success') {
      setSearchParams({}, { replace: true });
      setAwaitingPayment(false);
      setPaymentSuccess(true);
      setJoinDialogOpen(true);
      if (id) fetchTournamentData();
    } else if (paymentStatus === 'cancelled') {
      toast.info('Payment was cancelled. You have not been registered.');
      setSearchParams({}, { replace: true });
      setAwaitingPayment(false);
      setIsStripeRedirecting(false);
    }
  }, [searchParams]);

  // Poll participants table while awaiting payment to detect Stripe completion
  useEffect(() => {
    if (!awaitingPayment || !user || !id) return;
    let cancelled = false;
    const startTime = Date.now();
    const TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

    const interval = setInterval(async () => {
      if (cancelled) return;
      if (Date.now() - startTime > TIMEOUT_MS) {
        clearInterval(interval);
        toast.error('Payment verification timed out. Please use Retry Payment or contact support.');
        return;
      }
      const { data } = await supabase
        .from('participants')
        .select('id')
        .eq('tournament_id', id)
        .eq('user_id', user.id)
        .maybeSingle();
      if (data && !cancelled) {
        setAwaitingPayment(false);
        setPaymentSuccess(true);
        setJoinDialogOpen(true);
        fetchTournamentData();
        clearInterval(interval);
      }
    }, 4000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [awaitingPayment, user, id]);

  // Realtime subscription for match updates (no-show, results, etc.)
  useEffect(() => {
    if (!id) return;
    const channel = supabase
      .channel(`matches-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches', filter: `tournament_id=eq.${id}` },
        () => fetchTournamentData()
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [id]);

  const fetchTournamentData = async () => {
    setIsLoading(true);

    const { data: tournamentData, error: tournamentError } = await supabase
      .from('tournaments')
      .select('*')
      .eq('id', id)
      .single();

    if (tournamentError || !tournamentData) {
      toast.error('Tournament not found');
      navigate('/tournaments');
      return;
    }

    setTournament(tournamentData as Tournament);

    const { data: participantsData } = await supabase
      .from('participants')
      .select('id, user_id, seed, checked_in, disqualified, in_game_username')
      .eq('tournament_id', id)
      .order('seed', { ascending: true });

    if (participantsData && participantsData.length > 0) {
      const userIds = participantsData.map(p => p.user_id);
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, avatar_url')
        .in('user_id', userIds);

      const profilesMap = new Map(
        (profilesData ?? []).map(p => [p.user_id, p])
      );

      const enrichedParticipants: Participant[] = participantsData.map(p => ({
        id: p.id,
        user_id: p.user_id,
        seed: p.seed,
        checked_in: p.checked_in,
        disqualified: (p as any).disqualified ?? false,
        in_game_username: (p as any).in_game_username ?? null,
        profiles: profilesMap.get(p.user_id) ?? {
          username: 'Unknown',
          display_name: null,
          avatar_url: null,
        },
      }));

      setParticipants(enrichedParticipants);
    } else {
      setParticipants([]);
    }

    const { data: matchesData } = await supabase
      .from('matches')
      .select('*')
      .eq('tournament_id', id)
      .order('round', { ascending: true })
      .order('match_number', { ascending: true });

    setMatches(matchesData ?? []);
    setIsLoading(false);
  };

  const handleJoin = async (inGameUsername: string) => {
    if (!user || !tournament) return;
    if (isBanned) {
      toast.error('Your account has been restricted from participating in tournaments.');
      return;
    }
    
    const hasAedFee = tournament.entry_fee_aed > 0;
    
    // If there's an AED fee, redirect to Stripe Checkout
    if (hasAedFee) {
      setIsStripeRedirecting(true);
      try {
        // First deduct BP if there's a BP fee too
        if (tournament.entry_fee_points > 0) {
          const { data: wallet } = await supabase
            .from('wallets')
            .select('balance')
            .eq('user_id', user.id)
            .single();
          
          if (!wallet || wallet.balance < tournament.entry_fee_points) {
            toast.error(`Insufficient BP balance. You need ${tournament.entry_fee_points} BP.`);
            setIsStripeRedirecting(false);
            return;
          }
        }

        const { data, error } = await supabase.functions.invoke('create-tournament-checkout', {
          body: {
            tournament_id: tournament.id,
            in_game_username: inGameUsername,
            success_url: `${window.location.origin}/tournaments/${tournament.id}?payment=success`,
            cancel_url: `${window.location.origin}/tournaments/${tournament.id}?payment=cancelled`,
          },
        });

        if (error) throw error;
        if (data?.checkout_url) {
          window.location.href = data.checkout_url;
        } else {
          throw new Error('No checkout URL returned');
        }
      } catch (error: unknown) {
        toast.error((error as Error).message || 'Failed to create payment session');
        setIsStripeRedirecting(false);
      }
      return;
    }

    // No AED fee — direct join
    setIsJoining(true);
    try {
      // Deduct BP entry fee if applicable
      if (tournament.entry_fee_points > 0) {
        const { error: feeErr } = await supabase.rpc('deduct_entry_fee' as any, {
          _user_id: user.id,
          _tournament_id: tournament.id,
          _amount: tournament.entry_fee_points,
          _tournament_name: tournament.name,
        });
        if (feeErr) {
          toast.error(feeErr.message?.includes('Insufficient') ? `Insufficient BP. You need ${tournament.entry_fee_points} BP to join.` : feeErr.message);
          setIsJoining(false);
          return;
        }
      }

      const { error } = await supabase
        .from('participants')
        .insert({ tournament_id: tournament.id, user_id: user.id, in_game_username: inGameUsername } as any);
      if (error) throw error;

      // Award 10 BP participation bonus
      const { error: bpErr } = await supabase.rpc('award_points', {
        _user_id: user.id,
        _amount: 10,
        _type: 'participation_bonus',
        _reference_id: tournament.id,
        _description: `Participation bonus for joining: ${tournament.name}`,
      });
      if (bpErr) console.error('Failed to award participation BP:', bpErr);

      // Award 10 XP for tournament registration
      const { error: xpErr } = await supabase.rpc('award_xp' as any, {
        _user_id: user.id,
        _amount: 10,
        _type: 'registration_xp',
        _reference_id: tournament.id,
        _description: `Registration XP for joining: ${tournament.name}`,
      });
      if (xpErr) console.error('Failed to award registration XP:', xpErr);

      // Notify user of successful registration
      await supabase.rpc('notify_user' as any, {
        _user_id: user.id,
        _type: 'tournament_registration',
        _title: "You're Registered!",
        _message: `You've successfully joined "${tournament.name}". Good luck!`,
        _link: `/tournaments/${tournament.id}`,
      });

      toast.success('Successfully joined the tournament! +10 BP +10 XP');
      setPaymentSuccess(true);
      fetchTournamentData();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to join tournament');
    } finally {
      setIsJoining(false);
    }
  };

  const handleLeave = async () => {
    if (!user || !tournament) return;
    setIsLeaving(true);
    try {
      // Revoke bonuses and refund entry fee via secure RPC
      await supabase.rpc('revoke_join_bonus' as any, {
        _user_id: user.id,
        _tournament_id: tournament.id,
        _tournament_name: tournament.name,
        _entry_fee: tournament.entry_fee_points ?? 0,
      });

      const { error } = await supabase
        .from('participants')
        .delete()
        .eq('tournament_id', tournament.id)
        .eq('user_id', user.id);
      if (error) throw error;

      toast.success('Left the tournament. Bonuses revoked (−10 BP, −10 XP). Entry fee is non-refundable.');
      setLeaveDialogOpen(false);
      fetchTournamentData();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to leave tournament');
    } finally {
      setIsLeaving(false);
    }
  };
  const countdown = useCountdown(tournament?.start_date ?? null);

  if (isLoading || !tournament) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const coverImg = (tournament as any).cover_crops?.detail || tournament.cover_image_url || getGameImage(tournament.game);
  const totalPoints = (tournament.prize_1st_points ?? 0) + (tournament.prize_2nd_points ?? 0) + (tournament.prize_3rd_points ?? 0);
  const totalAed = (tournament.prize_1st_aed ?? 0) + (tournament.prize_2nd_aed ?? 0) + (tournament.prize_3rd_aed ?? 0);
  const anyPoints = totalPoints > 0;
  const anyAed = totalAed > 0;
  const maxSlots = tournament.max_participants ?? 64;
  const slotsAvailable = maxSlots - participants.length;
  const fillPct = Math.min(100, (participants.length / maxSlots) * 100);
  const isCompleted = ['finalized', 'cancelled', 'archived'].includes(tournament.status);
  const isLive = tournament.status === 'started';
  const accent = isCompleted ? '#4A4A4A' : isLive ? '#076BDD' : '#FF0000';
  const prizeContent = (() => {
    const parts: React.ReactNode[] = [];
    if (anyPoints) parts.push(<span key="bp" className="inline-flex items-center gap-0.5"><BpIcon size={14} />{totalPoints.toLocaleString()}</span>);
    if (anyAed) parts.push(<span key="aed">{totalAed} AED</span>);
    if (parts.length === 0) return <span>Glory Only</span>;
    return parts.reduce<React.ReactNode[]>((acc, part, i) => { if (i > 0) acc.push(<span key={`sep-${i}`}> + </span>); acc.push(part); return acc; }, []);
  })();
  const feeContent = (() => {
    const parts: React.ReactNode[] = [];
    if (tournament.entry_fee_points > 0) parts.push(<span key="bp" className="inline-flex items-center gap-0.5"><BpIcon size={12} />{tournament.entry_fee_points}</span>);
    if (tournament.entry_fee_aed > 0) parts.push(<span key="aed">{tournament.entry_fee_aed} AED</span>);
    if (parts.length === 0) return <span>FREE</span>;
    return parts.reduce<React.ReactNode[]>((acc, part, i) => { if (i > 0) acc.push(<span key={`sep-${i}`}> + </span>); acc.push(part); return acc; }, []);
  })();
  const dateStr = tournament.start_date ? format(new Date(tournament.start_date), "EEE, dd MMM · HH:mm") : '';
  const showAvatars = Math.min(6, participants.length);
  const overflow = participants.length > 6 ? participants.length - 6 : 0;
  const statusLabelsMap: Record<string, string> = { draft: 'Draft', open: 'Open', started: 'Live', finalized: 'Completed', cancelled: 'Cancelled', archived: 'Archived' };

  return (
    <Layout>
      <div className="max-w-[1160px] w-full mx-auto px-4 py-6">
        {/* Back Link */}
        <button
          onClick={() => navigate('/tournaments')}
          className="inline-flex items-center gap-2 px-5 py-2 rounded font-display text-sm font-bold tracking-wider text-foreground hover:text-primary transition-colors mb-6 uppercase"
          style={{ background: 'rgba(16, 16, 16, 0.5)', boxShadow: '0px 4px 0px #076BDD' }}
        >
          <ChevronLeft className="h-4 w-4" />
          ALL TOURNAMENTS
        </button>

        {/* ═══ HERO — Notched SVG card (same as featured banner) ═══ */}
        <div className="relative w-full flex justify-center mb-8" style={{ height: '550px' }}>
          <div className="relative" style={{ width: '1140px', height: '550px', flexShrink: 0 }}>
            <svg width="1140" height="550" viewBox="0 0 1140 550" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
              <foreignObject x="-4" y="-4" width="1148" height="558">
                <div style={{ backdropFilter: 'blur(2px)', clipPath: 'url(#detail_bgblur)', height: '100%', width: '100%' }} />
              </foreignObject>
              <path d="M291.529 0.5H1130C1135.25 0.5 1139.5 4.7533 1139.5 10V540C1139.5 545.247 1135.25 549.5 1130 549.5H10C4.75331 549.5 0.5 545.247 0.5 540V84.5C0.500004 79.2533 4.7533 75 10 75H234.602C238.252 74.9999 241.64 73.1039 243.55 69.9932L283.433 5.0293C285.161 2.21487 288.227 0.5 291.529 0.5Z" fill="url(#detail_fill)" fillOpacity="0.2" stroke="url(#detail_stroke)" />
              <defs>
                <clipPath id="detail_bgblur" transform="translate(4 4)">
                  <path d="M291.529 0.5H1130C1135.25 0.5 1139.5 4.7533 1139.5 10V540C1139.5 545.247 1135.25 549.5 1130 549.5H10C4.75331 549.5 0.5 545.247 0.5 540V84.5C0.500004 79.2533 4.7533 75 10 75H234.602C238.252 74.9999 241.64 73.1039 243.55 69.9932L283.433 5.0293C285.161 2.21487 288.227 0.5 291.529 0.5Z" />
                </clipPath>
                <linearGradient id="detail_fill" x1="570" y1="0" x2="570" y2="550" gradientUnits="userSpaceOnUse">
                  <stop stopColor={accent} /><stop offset="1" stopColor="#000000" />
                </linearGradient>
                <linearGradient id="detail_stroke" x1="570" y1="550" x2="570" y2="0" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#4A4A4A" /><stop offset="1" stopColor={accent} />
                </linearGradient>
              </defs>
            </svg>

            {/* Prize ribbon */}
            <div className="absolute top-0 left-0 flex items-center gap-[8px] px-4 z-10" style={{ width: '261px', height: '60px' }}>
              <svg width="261" height="60" viewBox="0 0 261 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
                <path fillRule="evenodd" clipRule="evenodd" d="M250.458 0C258.277 0 263.071 8.56888 258.98 15.2319L234.731 54.7319C232.912 57.6945 229.685 59.5 226.209 59.5H10C4.47715 59.5 0 55.0228 0 49.5V10C0 4.47715 4.47715 0 10 0H250.458Z" fill={accent} />
              </svg>
              <img src={iconTrophy} alt="" className="w-[30px] h-[30px] relative z-10" />
              <span className="text-white text-2xl font-bold font-body leading-[31px] relative z-10 inline-flex items-center gap-1">{prizeContent}</span>
            </div>

            {/* Countdown */}
            {!isCompleted && (
              <div className="absolute left-[295px] top-[15px] flex items-center gap-[5px]">
                <img src={iconClock} alt="" className="w-[30px] h-[30px]" />
                <span className="text-white text-2xl font-bold font-body leading-[31px]">
                  {countdown.isExpired ? (isLive ? 'LIVE' : 'Starting Soon') : `${countdown.days > 0 ? `${countdown.days}d ` : ''}${String(countdown.hours).padStart(2, '0')}h ${String(countdown.minutes).padStart(2, '0')}m ${String(countdown.seconds).padStart(2, '0')}s`}
                </span>
              </div>
            )}

            {/* Cover image (right) */}
            <div className="absolute rounded-[5px] overflow-hidden" style={{ left: '556px', top: '17.5px', width: '564px', height: '517px' }}>
              <img src={coverImg} alt={tournament.name} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = getGameImage(tournament.game); }} />
              <div className="absolute left-0 bottom-0 flex items-center gap-[5px] p-[5px] rounded-tr-[5px]" style={{ background: '#700000', border: `1px solid ${accent}`, height: '38px' }}>
                <span className="text-white text-xl font-bold font-body leading-[26px]">{tournament.game}</span>
                <div className="flex items-center justify-center px-[5px] py-px rounded-[5px]" style={{ background: accent }}>
                  <PlatformLogo platform={tournament.platform} size="sm" />
                </div>
              </div>
              <div className="absolute right-[6px] top-[6px] flex items-center justify-center px-2.5 py-[5px] rounded-[5px]" style={{ background: accent }}>
                <span className="text-white text-2xl font-bold font-body leading-[31px]">{statusLabelsMap[tournament.status] || tournament.status}</span>
              </div>
            </div>

            {/* Left content */}
            <div className="absolute left-[16px] top-[91.5px] flex flex-col gap-[10px]" style={{ width: '514px' }}>
              <div className="flex flex-col gap-[20px] px-[10px]" style={{ width: '514px' }}>
                {dateStr && <span className="text-white text-base font-normal font-body leading-5">{dateStr}</span>}
                <h1 className="text-white text-[40px] font-bold font-body leading-[100%]">{tournament.name}</h1>
                <p className="text-white text-xs font-bold font-display tracking-widest uppercase">{tournament.tournament_type.replace(/_/g, ' ')}</p>
                <p className="text-white/60 text-sm font-body">Created {format(new Date(tournament.created_at), 'MMMM do, yyyy h:mm a')}</p>

                {/* Player count + progress */}
                <div className="flex flex-col gap-[5px]" style={{ width: '494px' }}>
                  <div className="h-5 relative" style={{ width: '494px' }}>
                    <img src={iconUsers} alt="" className="w-5 h-5 absolute left-0 top-0" style={{ transform: 'matrix(-1, 0, 0, 1, 0, 0)' }} />
                    <span className="absolute left-7 top-[5px] text-white text-[10px] font-bold font-body leading-[13px]">{participants.length} / {maxSlots} Players</span>
                  </div>
                  <div className="h-1 flex items-start bg-black border border-white/20" style={{ width: '494px' }}>
                    <div className="h-1 transition-all duration-500" style={{ width: `${fillPct}%`, background: accent }} />
                  </div>
                </div>
              </div>

              {/* Avatars + slots */}
              <div className="flex items-center gap-[10px] p-[10px]" style={{ width: '514px', height: '57px' }}>
                <div className="relative flex items-center" style={{ width: '159px', height: '30px' }}>
                  {Array.from({ length: showAvatars }).map((_, i) => {
                    const p = participants[i];
                    return (
                      <div key={i} className="w-[30px] h-[30px] rounded-full border border-black absolute overflow-hidden" style={{ left: `${i * 22}px`, backgroundColor: `hsl(${(i * 70 + 200) % 360} 40% 40%)` }}>
                        {p?.profiles?.avatar_url && <img src={p.profiles.avatar_url} alt="" className="w-full h-full object-cover" />}
                      </div>
                    );
                  })}
                  {overflow > 0 && (
                    <div className="w-[30px] h-[30px] rounded-full border border-black absolute flex items-center justify-center" style={{ left: `${showAvatars * 22}px`, background: accent }}>
                      <span className="text-white text-sm font-bold font-body leading-[18px]">+{overflow}</span>
                    </div>
                  )}
                </div>
                {!isCompleted && slotsAvailable > 0 && <span className="text-white text-xl font-bold font-body leading-[26px]">{slotsAvailable} Slots Available</span>}
              </div>

              {/* Entry fee + Join / Check-in */}
              {!isCompleted && (() => {
                // Check-in button replaces entry fee row
                if (canCheckIn) {
                  return (
                    <div className="flex flex-col items-start px-[10px]">
                      <button
                        onClick={async () => {
                          if (!user || !tournament) return;
                          setIsCheckingIn(true);
                          try {
                            const { error } = await supabase.from('participants').update({ checked_in: true }).eq('tournament_id', tournament.id).eq('user_id', user.id);
                            if (error) throw error;
                            toast.success('Checked in successfully!');
                            fetchTournamentData();
                          } catch (error: unknown) { toast.error((error as Error).message || 'Failed to check in'); } finally { setIsCheckingIn(false); }
                        }}
                        disabled={isCheckingIn}
                        className="h-[30px] flex items-center justify-center rounded-[10px] cursor-pointer hover:opacity-90 transition-opacity"
                        style={{ width: '351px', background: '#076BDD', border: '1px solid #FFFFFF', boxShadow: '0px 0px 10px #076BDD' }}
                      >
                        {isCheckingIn ? (
                          <Loader2 className="h-4 w-4 animate-spin text-white mr-2" />
                        ) : null}
                        <span className="text-white text-sm font-bold font-body leading-[18px]">
                          Check In {countdown.formatted}
                        </span>
                      </button>
                    </div>
                  );
                }
                // Already checked in
                if (isCheckedIn && tournament.status === 'open') {
                  return (
                    <div className="flex flex-col items-start px-[10px]">
                      <span className="text-white text-[10px] font-bold font-body leading-[13px] text-center w-[351px]">ENTRY FEE</span>
                      <div className="h-[30px] flex items-center rounded-[10px] overflow-hidden" style={{ width: '351px', background: `linear-gradient(180deg, rgba(102,102,102,0.5) 0%, rgba(0,0,0,0.5) 100%), ${accent}`, backgroundBlendMode: 'hard-light, normal', border: '1px solid #FFFFFF', boxShadow: `0px 0px 10px ${accent}` }}>
                        <div className="h-[30px] flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white" style={{ width: '175.5px' }}>
                          <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
                        </div>
                        <div className="h-[30px] flex items-center justify-center p-[5px]" style={{ width: '175.5px' }}>
                          <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-1"><UserCheck className="h-4 w-4" />Checked In ✓</span>
                        </div>
                      </div>
                    </div>
                  );
                }
                // Live tournament — disabled join
                if (isLive) {
                  return (
                    <div className="flex flex-col items-start px-[10px]">
                      <span className="text-white text-[10px] font-bold font-body leading-[13px] text-center w-[351px]">ENTRY FEE</span>
                      <div className="h-[30px] flex items-center rounded-[10px] overflow-hidden" style={{ width: '351px', background: `linear-gradient(180deg, rgba(102,102,102,0.5) 0%, rgba(0,0,0,0.5) 100%), ${accent}`, backgroundBlendMode: 'hard-light, normal', border: '1px solid #FFFFFF', boxShadow: `0px 0px 10px ${accent}` }}>
                        <div className="h-[30px] flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white" style={{ width: '175.5px' }}>
                          <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
                        </div>
                        <div className="h-[30px] flex items-center justify-center p-[5px] opacity-50 pointer-events-none" style={{ width: '175.5px' }}>
                          <span className="text-white text-sm font-bold font-body leading-[18px]">Tournament Live</span>
                        </div>
                      </div>
                    </div>
                  );
                }
                // Default: entry fee + join
                return (
                  <div className="flex flex-col items-start px-[10px]">
                    <span className="text-white text-[10px] font-bold font-body leading-[13px] text-center w-[351px]">ENTRY FEE</span>
                    <div className="h-[30px] flex items-center rounded-[10px] overflow-hidden" style={{ width: '351px', background: `linear-gradient(180deg, rgba(102,102,102,0.5) 0%, rgba(0,0,0,0.5) 100%), ${accent}`, backgroundBlendMode: 'hard-light, normal', border: '1px solid #FFFFFF', boxShadow: `0px 0px 10px ${accent}` }}>
                      <div className="h-[30px] flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white" style={{ width: '175.5px' }}>
                        <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
                      </div>
                      {(() => {
                        const isFull = tournament.max_participants !== null && participants.length >= (tournament.max_participants ?? 0);
                        if (isFull && !isParticipant && user) {
                          return (
                            <div className="h-[30px] flex items-center justify-center p-[5px] opacity-50 pointer-events-none" style={{ width: '175.5px' }}>
                              <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">Slots Full</span>
                            </div>
                          );
                        }
                        return (
                          <button onClick={() => { if (canJoin) setJoinDialogOpen(true); else if (!user && tournament.status === 'open') navigate('/auth?mode=signup'); }} className="h-[30px] flex items-center justify-center p-[5px] cursor-pointer hover:opacity-80 transition-opacity" style={{ width: '175.5px' }}>
                            <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">{isParticipant ? 'Joined ✓' : 'Join Tournament'}</span>
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                );
              })()}

              {/* How to Play */}
              <div className="px-[10px] pt-[5px]">
                <HowToPlayDialog game={tournament.game} platform={tournament.platform} />
              </div>
            </div>
          </div>
        </div>

        {/* Action buttons below hero */}
        <div className="flex flex-wrap items-center gap-3 mb-6 max-w-[1160px] mx-auto">
          {canLeave && (
            <AlertDialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
              <Button variant="outline" size="sm" onClick={() => setLeaveDialogOpen(true)} disabled={isLeaving}>
                {isLeaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserMinus className="h-4 w-4 mr-2" />}Leave
              </Button>
              <AlertDialogContent>
                <AlertDialogHeader><AlertDialogTitle>Leave tournament?</AlertDialogTitle><AlertDialogDescription>{leaveTournamentDescription}</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isLeaving}>Keep Spot</AlertDialogCancel>
                  <AlertDialogAction onClick={handleLeave} disabled={isLeaving} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    {isLeaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Confirm Leave
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {/* Admin Controls */}
        {isAdmin && tournament && (
          <Card className="bg-card/60 backdrop-blur-sm border border-warning/30 rounded-xl mb-8">
            <CardContent className="py-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="h-4 w-4 text-warning" />
                <span className="font-display text-sm text-warning tracking-wide">Admin Controls</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(tournament.status === 'draft' || tournament.status === 'open') && (
                  <Button variant="outline" size="sm" onClick={openEditDialog}>
                    <Pencil className="h-4 w-4 mr-1" />Edit Details
                  </Button>
                )}
                {tournament.status === 'draft' && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => handleOpenRegistration(tournament)} disabled={actionLoading === tournament.id}>
                      {actionLoading === tournament.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Users className="h-4 w-4 mr-1" />Open Registration</>}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteTournament(tournament, () => navigate('/admin'))} disabled={actionLoading === tournament.id} className="text-destructive hover:text-destructive">
                      <Trash2 className="h-4 w-4 mr-1" />Delete
                    </Button>
                  </>
                )}
                {tournament.status === 'open' && (
                  <>
                    <Button variant="default" size="sm" onClick={() => handleStartTournament(tournament)} disabled={actionLoading === tournament.id}>
                      {actionLoading === tournament.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Play className="h-4 w-4 mr-1" />Start Tournament</>}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleRearrangeBrackets(tournament)} disabled={actionLoading === tournament.id}>
                      <RefreshCw className="h-4 w-4 mr-1" />Rearrange Brackets
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleCancelTournament(tournament)} disabled={actionLoading === tournament.id} className="text-destructive hover:text-destructive">
                      <XCircle className="h-4 w-4 mr-1" />Cancel
                    </Button>
                  </>
                )}
                {tournament.status === 'started' && (
                  <>
                    <Button variant="gold" size="sm" onClick={() => handleFinalizeTournament(tournament)} disabled={actionLoading === tournament.id}>
                      {actionLoading === tournament.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Flag className="h-4 w-4 mr-1" />Finalize</>}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleCancelTournament(tournament)} disabled={actionLoading === tournament.id} className="text-destructive hover:text-destructive">
                      <XCircle className="h-4 w-4 mr-1" />Cancel
                    </Button>
                  </>
                )}
                {tournament.status === 'finalized' && (
                  <Button variant="outline" size="sm" onClick={() => handleArchiveTournament(tournament)} disabled={actionLoading === tournament.id}>
                    {actionLoading === tournament.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Archive className="h-4 w-4 mr-1" />Archive</>}
                  </Button>
                )}
                {(tournament.status === 'archived' || tournament.status === 'cancelled') && (
                  <span className="text-xs text-muted-foreground">No actions available for {tournament.status} tournaments.</span>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Edit Tournament Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-xl font-bold">Edit Tournament</DialogTitle>
            </DialogHeader>
            <div className="space-y-6">

              {/* Cover Image Section */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-display font-semibold text-foreground">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  Cover Image
                </h3>
                <div className="relative">
                  {coverPreview ? (
                    <div className="relative rounded-lg overflow-hidden border border-border">
                      <img src={coverPreview} alt="Cover preview" className="w-full h-32 object-cover" />
                      <button
                        type="button"
                        onClick={() => { setCoverFile(null); setCoverPreview(null); setEditCoverCrops(null); }}
                        className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm rounded-full p-1 hover:bg-background transition-colors"
                      >
                        <XCircle className="h-4 w-4 text-muted-foreground" />
                      </button>
                      {(editCoverCrops || (tournament as any)?.cover_crops) && (
                        <span className="absolute top-2 left-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary/80 text-primary-foreground">
                          Cropped ✓
                        </span>
                      )}
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                      <ImagePlus className="h-8 w-8 text-muted-foreground mb-2" />
                      <span className="text-xs text-muted-foreground">Click to upload cover image</span>
                      <span className="text-xs text-muted-foreground/60">Max 5MB • JPG, PNG, WebP</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleCoverFileChange} />
                    </label>
                  )}
                </div>
                {coverPreview && (
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditCropDialogOpen(true)}>
                    {editCoverCrops ? 'Re-crop Sections' : 'Crop for Sections'}
                  </Button>
                )}
                {coverPreview && (
                  <CoverCropDialog
                    open={editCropDialogOpen}
                    imageSrc={coverPreview}
                    onComplete={async (blobs) => {
                      setEditCropDialogOpen(false);
                      try {
                        const urls: Record<string, string> = {};
                        const uid = crypto.randomUUID();
                        for (const [key, blob] of Object.entries(blobs)) {
                          const path = `crops/${uid}-${key}.webp`;
                          const { error } = await supabase.storage
                            .from('tournament-covers')
                            .upload(path, blob);
                          if (error) throw error;
                          const { data } = supabase.storage
                            .from('tournament-covers')
                            .getPublicUrl(path);
                          urls[key] = data.publicUrl;
                        }
                        setEditCoverCrops(urls as unknown as CoverCrops);
                        toast.success('Cover crops saved!');
                      } catch {
                        toast.error('Failed to upload cropped images');
                      }
                    }}
                    onCancel={() => setEditCropDialogOpen(false)}
                  />
                )}
              </div>

              {/* Game & Format Section */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-display font-semibold text-foreground">
                  <Gamepad2 className="h-4 w-4 text-primary" />
                  Game & Format
                </h3>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Tournament Name *</Label>
                    <Input value={editForm.name} onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Game *</Label>
                      <Select value={editForm.game} onValueChange={(v) => setEditForm(prev => ({ ...prev, game: v, match_duration_minutes: GAME_DEFAULT_DURATION[v as keyof typeof GAME_DEFAULT_DURATION] ?? 30 }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {SUPPORTED_GAMES.map(g => (<SelectItem key={g} value={g}>{g}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Platform</Label>
                      <div className="flex items-center rounded-md border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                        <PlatformLogo platform={GAME_PLATFORMS[editForm.game as keyof typeof GAME_PLATFORMS]} size="lg" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Max Participants</Label>
                    <Select value={String(editForm.max_participants)} onValueChange={(val) => setEditForm(prev => ({ ...prev, max_participants: parseInt(val) }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[4, 8, 16, 32].map(n => (<SelectItem key={n} value={String(n)}>{n} Players</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Schedule Section */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-display font-semibold text-foreground">
                  <Calendar className="h-4 w-4 text-primary" />
                  Schedule
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Start Date</Label>
                    <Input type="date" value={editForm.start_date} onChange={(e) => setEditForm(prev => ({ ...prev, start_date: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Start Time</Label>
                    <Input type="time" value={editForm.start_time} onChange={(e) => setEditForm(prev => ({ ...prev, start_time: e.target.value }))} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />Match Duration (min)
                    </Label>
                    <Input type="number" min="5" value={editForm.match_duration_minutes} onChange={(e) => setEditForm(prev => ({ ...prev, match_duration_minutes: parseInt(e.target.value) || 30 }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />Result Submit (min)
                    </Label>
                    <Input type="number" min="5" value={editForm.result_submission_minutes} onChange={(e) => setEditForm(prev => ({ ...prev, result_submission_minutes: parseInt(e.target.value) || 30 }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <UserCheck className="h-3 w-3" />Check-in (min)
                    </Label>
                    <Input type="number" min="5" value={editForm.check_in_minutes} onChange={(e) => setEditForm(prev => ({ ...prev, check_in_minutes: parseInt(e.target.value) || 30 }))} />
                  </div>
                </div>
              </div>

              {/* Entry Fee Section */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-display font-semibold text-foreground">
                  <Ticket className="h-4 w-4 text-primary" />
                  Entry Fee
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                    <Input type="number" min="0" value={editForm.entry_fee_points} onChange={(e) => setEditForm(prev => ({ ...prev, entry_fee_points: parseInt(e.target.value) || 0 }))} placeholder="BP" className="pl-8" />
                  </div>
                  <div className="relative">
                    <Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-success" />
                    <Input type="number" min="0" value={editForm.entry_fee_aed} onChange={(e) => setEditForm(prev => ({ ...prev, entry_fee_aed: parseInt(e.target.value) || 0 }))} placeholder="AED" className="pl-8" />
                  </div>
                </div>
              </div>

              {/* Prizes Section */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-display font-semibold text-foreground">
                  <Medal className="h-4 w-4 text-primary" />
                  Prizes
                </h3>
                <div className="space-y-3">
                  <Label className="text-xs text-muted-foreground">🥇 1st Place</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                      <Input type="number" min="0" value={editForm.prize_1st_points} onChange={(e) => setEditForm(prev => ({ ...prev, prize_1st_points: parseInt(e.target.value) || 0 }))} placeholder="BP" className="pl-8" />
                    </div>
                    <div className="relative">
                      <Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-success" />
                      <Input type="number" min="0" value={editForm.prize_1st_aed} onChange={(e) => setEditForm(prev => ({ ...prev, prize_1st_aed: parseInt(e.target.value) || 0 }))} placeholder="AED" className="pl-8" />
                    </div>
                  </div>
                  <Label className="text-xs text-muted-foreground">🥈 2nd Place</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                      <Input type="number" min="0" value={editForm.prize_2nd_points} onChange={(e) => setEditForm(prev => ({ ...prev, prize_2nd_points: parseInt(e.target.value) || 0 }))} placeholder="BP" className="pl-8" />
                    </div>
                    <div className="relative">
                      <Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-success" />
                      <Input type="number" min="0" value={editForm.prize_2nd_aed} onChange={(e) => setEditForm(prev => ({ ...prev, prize_2nd_aed: parseInt(e.target.value) || 0 }))} placeholder="AED" className="pl-8" />
                    </div>
                  </div>
                  <Label className="text-xs text-muted-foreground">🥉 3rd–4th Place (total, split equally)</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                      <Input type="number" min="0" value={editForm.prize_3rd_points} onChange={(e) => setEditForm(prev => ({ ...prev, prize_3rd_points: parseInt(e.target.value) || 0 }))} placeholder="Total BP" className="pl-8" />
                    </div>
                    <div className="relative">
                      <Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-success" />
                      <Input type="number" min="0" value={editForm.prize_3rd_aed} onChange={(e) => setEditForm(prev => ({ ...prev, prize_3rd_aed: parseInt(e.target.value) || 0 }))} placeholder="Total AED" className="pl-8" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Details Section */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-display font-semibold text-foreground">
                  <FileText className="h-4 w-4 text-primary" />
                  Details
                </h3>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Description</Label>
                    <Textarea value={editForm.description} onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))} rows={3} />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <Label className="text-xs text-muted-foreground">Rules</Label>
                      <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={handleLoadDefaultRules} disabled={isLoadingRuleTemplates}>
                        {isLoadingRuleTemplates ? 'Loading…' : 'Load Default Rules'}
                      </Button>
                    </div>
                    <RichTextEditor value={editForm.rules} onChange={(html) => setEditForm(prev => ({ ...prev, rules: html }))} />
                  </div>
                </div>
              </div>

              <Button onClick={handleSaveEdit} disabled={isSaving || isUploadingCover} className="w-full" variant="neon">
                {isUploadingCover ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Uploading image...</> : isSaving ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving...</> : 'Save Changes'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* ═══ CONTENT TABS ═══ */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div>
            <TabsList className="tabs-underline">
              <TabsTrigger value="overview" className="tab-underline-trigger">Overview</TabsTrigger>
              <TabsTrigger value="rules" className="tab-underline-trigger">Rules</TabsTrigger>
              <TabsTrigger value="participants" className="tab-underline-trigger flex items-center gap-1.5">
                Participants
                <span className="px-1.5 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-bold">{participants.length}</span>
              </TabsTrigger>
              {tournament.status !== 'open' && tournament.status !== 'draft' && (
                <TabsTrigger value="bracket" className="tab-underline-trigger">Brackets</TabsTrigger>
              )}
              {tournament.status !== 'open' && tournament.status !== 'draft' && (
                <TabsTrigger value="matches" className="tab-underline-trigger">Matches</TabsTrigger>
              )}
            </TabsList>
            <div className="w-full mb-6" style={{ height: '2px', background: '#FFFFFF' }} />
          </div>

          {/* Overview Tab */}
          <TabsContent value="overview">
            {/* Background container matching Figma Frame 291 */}
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.1) 0%, rgba(7,107,221,0.1) 100%)', backdropFilter: 'blur(2px)' }}>
              <div className="flex flex-col lg:flex-row items-stretch gap-[10px]">
                {/* About - Left */}
                {tournament.description && (
                  <div className="flex-1 flex flex-col items-start p-[20px] gap-[10px] rounded-[10px] border border-white/20 min-w-0">
                    <h3 className="font-body font-bold text-2xl leading-[31px] text-white">About</h3>
                    <p className="font-body font-normal text-[13px] leading-[17px] text-white whitespace-pre-wrap">{tournament.description}</p>
                  </div>
                )}

                {/* Prize Pool - Right */}
                {hasPrizes ? (
                  <div className="w-full lg:w-[648px] flex flex-col items-start gap-[10px] rounded-[10px] shrink-0">
                    {/* Prize Pool Total */}
                    <div className="flex flex-row items-center p-[10px] gap-[50px] w-full h-[68px] rounded-[10px] border border-white/20" style={{ background: 'rgba(255,255,255,0.15)' }}>
                      <div className="flex flex-row items-center gap-[11px]">
                        <img src={iconPrizePool} alt="" className="w-12 h-12 object-contain rounded-full" />
                        <span className="font-display font-bold text-2xl leading-[30px] text-white">Prize Pool</span>
                      </div>
                      <div className="flex flex-row items-center flex-1 justify-end">
                        {anyPoints && <span className="font-body font-bold text-2xl leading-[31px] text-[#FFDD00] w-[140px] text-right">{totalPoints.toLocaleString()} BP</span>}
                        {anyAed && <span className="font-body font-bold text-2xl leading-[31px] text-[#FFDD00] w-[140px] text-right">{totalAed} AED</span>}
                      </div>
                    </div>

                    {/* Champion (1st Place) */}
                    {((tournament.prize_1st_points ?? 0) > 0 || (tournament.prize_1st_aed ?? 0) > 0) && (
                      <div className="flex flex-row items-center p-[10px] gap-[50px] w-full h-[68px] rounded-[10px] border border-white/20" style={{ background: 'rgba(255,255,255,0.15)' }}>
                        <div className="flex flex-row items-center gap-[10px]">
                          <img src={badge1st} alt="1st" className="w-12 h-12 object-contain rounded-full" />
                          <div className="flex flex-col items-start">
                            <span className="font-display font-bold text-2xl leading-[30px] text-white">Champion</span>
                            <span className="font-body font-medium text-sm leading-[18px] text-white">1st Place</span>
                          </div>
                        </div>
                        <div className="flex flex-row items-center flex-1 justify-end">
                          {(tournament.prize_1st_points ?? 0) > 0 && <span className="font-body font-bold text-2xl leading-[31px] text-white w-[140px] text-right">{(tournament.prize_1st_points ?? 0).toLocaleString()} BP</span>}
                          {(tournament.prize_1st_aed ?? 0) > 0 && <span className="font-body font-bold text-2xl leading-[31px] text-white w-[140px] text-right">{tournament.prize_1st_aed} AED</span>}
                        </div>
                      </div>
                    )}

                    {/* Runner-Up (2nd Place) */}
                    {((tournament.prize_2nd_points ?? 0) > 0 || (tournament.prize_2nd_aed ?? 0) > 0) && (
                      <div className="flex flex-row items-center p-[10px] gap-[50px] w-full h-[68px] rounded-[10px] border border-white/20" style={{ background: 'rgba(255,255,255,0.15)' }}>
                        <div className="flex flex-row items-center gap-[10px]">
                          <img src={badge2nd} alt="2nd" className="w-12 h-12 object-contain rounded-full" />
                          <div className="flex flex-col items-start">
                            <span className="font-display font-bold text-2xl leading-[30px] text-white">Runner-Up</span>
                            <span className="font-body font-medium text-sm leading-[18px] text-white">2nd Place</span>
                          </div>
                        </div>
                        <div className="flex flex-row items-center flex-1 justify-end">
                          {(tournament.prize_2nd_points ?? 0) > 0 && <span className="font-body font-bold text-2xl leading-[31px] text-white w-[140px] text-right">{(tournament.prize_2nd_points ?? 0).toLocaleString()} BP</span>}
                          {(tournament.prize_2nd_aed ?? 0) > 0 && <span className="font-body font-bold text-2xl leading-[31px] text-white w-[140px] text-right">{tournament.prize_2nd_aed} AED</span>}
                        </div>
                      </div>
                    )}

                    {/* Semi-Finalist (3rd Place) */}
                    {((tournament.prize_3rd_points ?? 0) > 0 || (tournament.prize_3rd_aed ?? 0) > 0) && (
                      <div className="flex flex-row items-center p-[10px] gap-[50px] w-full h-[68px] rounded-[10px] border border-white/20" style={{ background: 'rgba(255,255,255,0.15)' }}>
                        <div className="flex flex-row items-center gap-[10px]">
                          <img src={badge3rd} alt="3rd" className="w-12 h-12 object-contain rounded-full" />
                          <div className="flex flex-col items-start">
                            <span className="font-display font-bold text-2xl leading-[30px] text-white">Semi-Finalist <span className="text-base text-white/70">(each)</span></span>
                            <span className="font-body font-medium text-sm leading-[18px] text-white">3rd & 4th Place</span>
                          </div>
                        </div>
                        <div className="flex flex-row items-center flex-1 justify-end">
                          {(tournament.prize_3rd_points ?? 0) > 0 && <span className="font-body font-bold text-2xl leading-[31px] text-white w-[140px] text-right">{Math.floor((tournament.prize_3rd_points ?? 0) / 2).toLocaleString()} BP</span>}
                          {(tournament.prize_3rd_aed ?? 0) > 0 && <span className="font-body font-bold text-2xl leading-[31px] text-white w-[140px] text-right">{Math.floor((tournament.prize_3rd_aed ?? 0) / 2)} AED</span>}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-full lg:w-[648px] flex flex-col items-center justify-center gap-2 rounded-[10px] border border-white/20 p-10 shrink-0" style={{ background: 'rgba(255,255,255,0.15)' }}>
                    <Trophy className="w-10 h-10 text-white/60" />
                    <span className="font-display font-bold text-2xl leading-[30px] text-white">Glory Only</span>
                    <span className="font-body text-sm text-white/60">No prizes, just bragging rights!</span>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="rules">
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.1) 0%, rgba(7,107,221,0.1) 100%)', backdropFilter: 'blur(2px)' }}>
              <div className="rounded-[10px] border border-white/20 p-[20px]">
                {tournament.rules ? (
                  <div className="flex flex-col gap-[10px]">
                    <h3 className="font-display font-bold text-2xl leading-[31px] text-white uppercase">Rules</h3>
                    <RichTextDisplay content={tournament.rules} className="font-body text-[13px] leading-[17px] text-white" />
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No rules have been set for this tournament.</p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Participants Tab */}
          <TabsContent value="participants">
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.1) 0%, rgba(7,107,221,0.1) 100%)', backdropFilter: 'blur(2px)' }}>
              <ParticipantsList
                participants={participants}
                isAdmin={isAdmin}
                tournamentStarted={tournament.status === 'started'}
                canSeeIgn={isAdmin || isParticipant}
                onDisqualify={(playerId, playerName) => handleDisqualifyPlayer(tournament, playerId, playerName)}
              />
            </div>
          </TabsContent>

          {/* Bracket Tab */}
          <TabsContent value="bracket">
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.1) 0%, rgba(7,107,221,0.1) 100%)', backdropFilter: 'blur(2px)' }}>
              <BracketView
                matches={matches}
                participants={participants}
                matchDurationMinutes={tournament.match_duration_minutes}
                isAdmin={isAdmin}
                isParticipant={isParticipant}
                tournamentStatus={tournament.status}
                adminActionLoading={actionLoading === tournament.id}
                onResolveWinner={({ match, winnerId, player1Score, player2Score }) =>
                  handleResolveMatchWinner({ tournament, match, winnerId, player1Score, player2Score })
                }
                onDisqualify={(playerId, playerName) => handleDisqualifyPlayer(tournament, playerId, playerName)}
                onDoubleDisqualify={({ match, player1Name, player2Name }) =>
                  handleDoubleDisqualify(tournament, match, player1Name, player2Name)
                }
              />
            </div>
          </TabsContent>

          {/* Matches Tab */}
          <TabsContent value="matches">
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.1) 0%, rgba(7,107,221,0.1) 100%)', backdropFilter: 'blur(2px)' }}>
              <div className="space-y-4">
                {matches.length === 0 ? (
                  <div className="py-12 text-center">
                    <Trophy className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">Matches will appear here once the tournament starts</p>
                  </div>
                ) : (
                  matches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      participants={participants}
                      tournamentId={tournament.id}
                      game={tournament.game}
                      matchDurationMinutes={tournament.match_duration_minutes}
                      resultSubmissionMinutes={tournament.result_submission_minutes}
                      isParticipant={isParticipant}
                      isAdmin={isAdmin}
                      canSeeIgn={isAdmin || isParticipant}
                      onUpdate={fetchTournamentData}
                    />
                  ))
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Confirm Action Dialog */}
      <AlertDialog open={!!confirmAction} onOpenChange={(open) => !open && dismissConfirmAction()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmAction?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmAction?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeConfirmedAction}
              className={confirmAction?.type === 'finalize' ? '' : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'}
            >
              {confirmAction?.type === 'delete'
                ? 'Delete'
                : confirmAction?.type === 'cancel'
                  ? 'Cancel Tournament'
                  : confirmAction?.type === 'disqualify'
                    ? 'Disqualify'
                    : confirmAction?.type === 'double_disqualify'
                      ? 'Confirm Double DQ'
                      : 'Finalize'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Join Tournament Dialog */}
      {tournament && (
        <JoinTournamentDialog
          open={joinDialogOpen}
          onOpenChange={(v) => {
            setJoinDialogOpen(v);
            if (!v) {
              setAwaitingPayment(false);
              setPaymentSuccess(false);
              setIsStripeRedirecting(false);
            }
          }}
          tournament={tournament}
          onJoin={handleJoin}
          isJoining={isJoining}
          isStripeRedirecting={isStripeRedirecting}
          awaitingPayment={awaitingPayment}
          paymentSuccess={paymentSuccess}
          onCancelPayment={() => {
            setAwaitingPayment(false);
            setIsStripeRedirecting(false);
          }}
        />
      )}
    </Layout>
  );
}
