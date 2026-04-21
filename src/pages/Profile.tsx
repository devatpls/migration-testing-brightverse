import { useState, useEffect, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  User, Trophy, Swords, Edit, Loader2,
  TrendingUp, TrendingDown, Medal, Lock, Star,
  Activity, CheckCircle2, AlertTriangle, Clock, LogIn,
  Settings, Save
} from 'lucide-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

import bvLogoText from '@/assets/bv-logo-text.png';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';
import { SUPPORTED_GAMES } from '@/lib/gameRuleTemplates';
import { BpIcon } from '@/components/BpIcon';
import { XpIcon } from '@/components/XpIcon';
import { TIER_CONFIG, getTier, formatTierRange, type TierConfigItem } from '@/lib/tierConfig';
import { AvatarCropDialog } from '@/components/profile/AvatarCropDialog';
import { NotchedPanel } from '@/components/profile/NotchedPanel';

const REGION_MAP: Record<string, { name: string; code: string }> = {
  AE: { name: 'UAE', code: 'ae' },
  SA: { name: 'Saudi Arabia', code: 'sa' },
  QA: { name: 'Qatar', code: 'qa' },
  KW: { name: 'Kuwait', code: 'kw' },
  BH: { name: 'Bahrain', code: 'bh' },
  OM: { name: 'Oman', code: 'om' },
  EG: { name: 'Egypt', code: 'eg' },
  JO: { name: 'Jordan', code: 'jo' },
  LB: { name: 'Lebanon', code: 'lb' },
  IQ: { name: 'Iraq', code: 'iq' },
  IN: { name: 'India', code: 'in' },
  PK: { name: 'Pakistan', code: 'pk' },
  GB: { name: 'United Kingdom', code: 'gb' },
  US: { name: 'United States', code: 'us' },
  DE: { name: 'Germany', code: 'de' },
  FR: { name: 'France', code: 'fr' },
  TR: { name: 'Turkey', code: 'tr' },
  PH: { name: 'Philippines', code: 'ph' },
  OTHER: { name: 'Other', code: 'other' },
};

interface TournamentStat {
  tournament_id: string;
  final_position: number | null;
  matches_played: number;
  matches_won: number;
  matches_lost: number;
  tournament: {
    name: string;
    game: string;
    status: string;
  };
}

interface MatchHistoryEntry {
  id: string;
  match_id: string;
  action: string;
  winner_id: string | null;
  score: string | null;
  created_at: string;
}

interface UnifiedActivity {
  id: string;
  type: string;
  label: string;
  detail?: string;
  date: string;
}

const GAME_COLORS: Record<string, string> = {
  'FC 25': 'hsl(217 90% 50%)',
  'Tekken 8': 'hsl(0 85% 52%)',
  'Valorant': 'hsl(350 80% 55%)',
};

const PAGE_SIZE = 5;

function PaginationControls({ current, total, onPageChange }: { current: number; total: number; onPageChange: (p: number) => void }) {
  return (
    <div className="flex items-center justify-center gap-2 pt-3">
      <button
        onClick={() => onPageChange(Math.max(1, current - 1))}
        disabled={current <= 1}
        className="flex items-center justify-center w-8 h-8 rounded-md border border-white/10 bg-white/5 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {Array.from({ length: total }, (_, i) => i + 1).map(page => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          className={`flex items-center justify-center w-8 h-8 rounded-md text-xs font-display transition-colors ${
            page === current
              ? 'bg-[#076BDD] text-white border border-[#076BDD]'
              : 'border border-white/10 bg-white/5 text-white hover:bg-white/10'
          }`}
        >
          {page}
        </button>
      ))}
      <button
        onClick={() => onPageChange(Math.min(total, current + 1))}
        disabled={current >= total}
        className="flex items-center justify-center w-8 h-8 rounded-md border border-white/10 bg-white/5 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ACTION_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  proof_uploaded: { label: 'Proof Uploaded', icon: CheckCircle2, color: 'text-success' },
  result_rejected: { label: 'Result Rejected', icon: AlertTriangle, color: 'text-destructive' },
  match_completed: { label: 'Match Completed', icon: Trophy, color: 'text-yellow-400' },
  tournament_joined: { label: 'Tournament Joined', icon: Swords, color: 'text-primary' },
  shop_redeemed: { label: 'Shop Redemption', icon: Star, color: 'text-accent' },
  tournament_payment: { label: 'Tournament Payment', icon: Activity, color: 'text-success' },
  tournament_finished: { label: 'Tournament Finished', icon: Medal, color: 'text-yellow-400' },
};

export default function Profile() {
  const { user, profile, isLoading: authLoading, refreshProfile } = useAuth();
  const [tournamentStats, setTournamentStats] = useState<TournamentStat[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchHistoryEntry[]>([]);
  const [unifiedActivity, setUnifiedActivity] = useState<UnifiedActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalXp, setTotalXp] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ display_name: '', bio: '', avatar_url: '', first_name: '', last_name: '' });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [rawAvatarUrl, setRawAvatarUrl] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [gameIds, setGameIds] = useState<Record<string, string>>({});
  const [savingGameId, setSavingGameId] = useState<string | null>(null);
  const [overallStats, setOverallStats] = useState({
    totalTournaments: 0,
    totalMatches: 0,
    totalWins: 0,
    totalLosses: 0,
    winRate: 0,
    tournamentsWon: 0,
  });
  const [walletBalance, setWalletBalance] = useState(0);
  const [totalEarningsAed, setTotalEarningsAed] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [tournamentPage, setTournamentPage] = useState(1);
  const [activityPage, setActivityPage] = useState(1);

  useEffect(() => {
    if (user) {
      fetchProfileData();
      fetchGameIds();
    }
  }, [user]);

  useEffect(() => {
    if (profile) {
      setEditForm({
        display_name: profile.display_name ?? '',
        bio: profile.bio ?? '',
        avatar_url: profile.avatar_url ?? '',
        first_name: (profile as any).first_name ?? '',
        last_name: (profile as any).last_name ?? '',
      });
      setAvatarFile(null);
      setAvatarPreviewUrl(null);
    }
  }, [profile]);

  useEffect(() => {
    if (!avatarFile) return;
    const objectUrl = URL.createObjectURL(avatarFile);
    setAvatarPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [avatarFile]);

  const fetchProfileData = async () => {
    if (!user) return;
    setIsLoading(true);

    const [participations, matchesP1, matchesP2, historyData, walletRes, aedEarningsRes, tourneyWinsRes, actParticipants, actRedemptions, actPayments, actStats] = await Promise.all([
      supabase.from('participants').select('tournament_id, created_at, tournaments(name, game, status)').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('matches').select('id, tournament_id, winner_id, status').eq('player1_id', user.id).eq('status', 'completed'),
      supabase.from('matches').select('id, tournament_id, winner_id, status').eq('player2_id', user.id).eq('status', 'completed'),
      supabase.from('match_history').select('*').eq('performed_by', user.id).order('created_at', { ascending: false }).limit(20),
      supabase.from('wallets').select('balance, xp').eq('user_id', user.id).single(),
      supabase.from('wallet_transactions').select('amount').eq('user_id', user.id).eq('type', 'prize_aed'),
      supabase.from('user_tournament_stats').select('id').eq('user_id', user.id).eq('final_position', 1),
      supabase.from('participants').select('id, created_at, tournaments(name)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
      supabase.from('shop_redemptions').select('id, created_at, points_spent, shop_items(name)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
      supabase.from('tournament_payments').select('id, created_at, amount_aed, status, tournaments(name)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
      supabase.from('user_tournament_stats').select('id, created_at, final_position, tournaments(name)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
    ]);

    const allMatches = [...(matchesP1.data ?? []), ...(matchesP2.data ?? [])];

    const tournamentMap = new Map<string, TournamentStat>();
    for (const p of participations.data ?? []) {
      const t = p.tournaments as unknown as { name: string; game: string; status: string };
      tournamentMap.set(p.tournament_id, {
        tournament_id: p.tournament_id,
        final_position: null,
        matches_played: 0,
        matches_won: 0,
        matches_lost: 0,
        tournament: { name: t?.name ?? '', game: t?.game ?? '', status: t?.status ?? '' },
      });
    }

    for (const m of allMatches) {
      const stat = tournamentMap.get(m.tournament_id);
      if (stat) {
        stat.matches_played++;
        if (m.winner_id === user.id) stat.matches_won++;
        else stat.matches_lost++;
      }
    }

    const stats = Array.from(tournamentMap.values());
    const participationOrder = new Map((participations.data ?? []).map((p, i) => [p.tournament_id, i]));
    stats.sort((a, b) => {
      const aIdx = participationOrder.get(a.tournament_id) ?? 0;
      const bIdx = participationOrder.get(b.tournament_id) ?? 0;
      return aIdx - bIdx;
    });
    setTournamentStats(stats);

    const totalMatches = allMatches.length;
    const totalWins = allMatches.filter(m => m.winner_id === user.id).length;
    setOverallStats({
      totalTournaments: stats.length,
      totalMatches,
      totalWins,
      totalLosses: totalMatches - totalWins,
      winRate: totalMatches > 0 ? Math.round((totalWins / totalMatches) * 100) : 0,
      tournamentsWon: tourneyWinsRes.data?.length ?? 0,
    });

    setMatchHistory(historyData.data ?? []);

    const activities: UnifiedActivity[] = [];

    for (const entry of historyData.data ?? []) {
      const cfg = ACTION_CONFIG[entry.action];
      activities.push({
        id: entry.id,
        type: entry.action,
        label: cfg?.label ?? entry.action.replace(/_/g, ' '),
        detail: entry.score ? `Score: ${entry.score}` : undefined,
        date: entry.created_at,
      });
    }

    for (const p of actParticipants.data ?? []) {
      const t = (p as any).tournaments as { name: string } | null;
      activities.push({
        id: `join-${p.id}`,
        type: 'tournament_joined',
        label: `Joined ${t?.name ?? 'a tournament'}`,
        date: p.created_at,
      });
    }

    for (const r of actRedemptions.data ?? []) {
      const item = (r as any).shop_items as { name: string } | null;
      activities.push({
        id: `redeem-${r.id}`,
        type: 'shop_redeemed',
        label: `Redeemed ${item?.name ?? 'an item'}`,
        detail: `${r.points_spent} BP`,
        date: r.created_at ?? '',
      });
    }

    for (const pay of actPayments.data ?? []) {
      const t = (pay as any).tournaments as { name: string } | null;
      activities.push({
        id: `pay-${pay.id}`,
        type: 'tournament_payment',
        label: `Paid ${pay.amount_aed} AED for ${t?.name ?? 'a tournament'}`,
        date: pay.created_at,
      });
    }

    for (const s of actStats.data ?? []) {
      const t = (s as any).tournaments as { name: string } | null;
      activities.push({
        id: `finish-${s.id}`,
        type: 'tournament_finished',
        label: `Finished #${s.final_position ?? '?'} in ${t?.name ?? 'a tournament'}`,
        date: s.created_at,
      });
    }

    activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setUnifiedActivity(activities);

    const walletData = walletRes.data as any;
    setTotalXp(walletData?.xp ?? 0);
    setWalletBalance(walletData?.balance ?? 0);
    setTotalEarningsAed((aedEarningsRes.data ?? []).reduce((sum: number, t: any) => sum + (t.amount ?? 0), 0));
    setIsLoading(false);
  };

  const fetchGameIds = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('player_game_ids' as any)
      .select('game, in_game_username')
      .eq('user_id', user.id);
    if (data) {
      const map: Record<string, string> = {};
      (data as any[]).forEach((row: any) => { map[row.game] = row.in_game_username; });
      setGameIds(map);
    }
  };

  const handleSaveGameId = async (game: string) => {
    if (!user) return;
    const username = gameIds[game]?.trim();
    if (!username) {
      await supabase.from('player_game_ids' as any).delete().eq('user_id', user.id).eq('game', game);
      toast.success(`Removed ${game} IGN`);
      return;
    }
    setSavingGameId(game);
    const { error } = await supabase.from('player_game_ids' as any).upsert(
      { user_id: user.id, game, in_game_username: username, updated_at: new Date().toISOString() } as any,
      { onConflict: 'user_id,game' }
    );
    if (error) {
      toast.error('Failed to save Game ID');
    } else {
      toast.success(`${game} IGN saved!`);
    }
    setSavingGameId(null);
  };

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      toast.error('Please upload a JPG, PNG, or WebP image.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      toast.error('Photo must be 2MB or smaller.');
      event.target.value = '';
      return;
    }
    const url = URL.createObjectURL(file);
    setRawAvatarUrl(url);
    setCropDialogOpen(true);
    event.target.value = '';
  };

  const handleCropComplete = (croppedFile: File) => {
    setAvatarFile(croppedFile);
    setAvatarPreviewUrl(URL.createObjectURL(croppedFile));
    setCropDialogOpen(false);
    if (rawAvatarUrl) URL.revokeObjectURL(rawAvatarUrl);
    setRawAvatarUrl(null);
  };

  const handleCropCancel = () => {
    setCropDialogOpen(false);
    if (rawAvatarUrl) URL.revokeObjectURL(rawAvatarUrl);
    setRawAvatarUrl(null);
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      let avatarUrl = editForm.avatar_url || null;
      if (avatarFile) {
        const fileExt = avatarFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const filePath = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('profile-avatars')
          .upload(filePath, avatarFile, { cacheControl: '3600', upsert: false });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('profile-avatars').getPublicUrl(filePath);
        avatarUrl = data.publicUrl;
      }
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: editForm.first_name && editForm.last_name
            ? `${editForm.first_name} ${editForm.last_name}`
            : editForm.display_name || null,
          bio: editForm.bio || null,
          avatar_url: avatarUrl,
          first_name: editForm.first_name || null,
          last_name: editForm.last_name || null,
        })
        .eq('user_id', user.id);
      if (error) throw error;
      await refreshProfile();
      setAvatarFile(null);
      setAvatarPreviewUrl(null);
      toast.success('Profile updated!');
      setEditOpen(false);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const [activityVisible, setActivityVisible] = useState(PAGE_SIZE);
  const visibleActivity = unifiedActivity.slice(0, activityVisible);

  const totalTournamentPages = Math.max(1, Math.ceil(tournamentStats.length / PAGE_SIZE));
  const paginatedTournaments = tournamentStats.slice((tournamentPage - 1) * PAGE_SIZE, tournamentPage * PAGE_SIZE);

  const totalActivityPages = Math.max(1, Math.ceil(unifiedActivity.length / PAGE_SIZE));
  const paginatedActivity = unifiedActivity.slice((activityPage - 1) * PAGE_SIZE, activityPage * PAGE_SIZE);

  // Group tournament stats by game for "Performance by Game"
  const performanceByGame = tournamentStats.reduce<Record<string, { wins: number; losses: number; played: number }>>((acc, stat) => {
    const game = stat.tournament.game;
    if (!acc[game]) acc[game] = { wins: 0, losses: 0, played: 0 };
    acc[game].wins += stat.matches_won;
    acc[game].losses += stat.matches_lost;
    acc[game].played += stat.matches_played;
    return acc;
  }, {});

  const TAB_ITEMS = [
    { value: 'overview', label: 'OVERVIEW' },
    { value: 'tournaments', label: 'TOURNAMENT HISTORY' },
    { value: 'gameids', label: 'GAME IDS' },
    { value: 'achievements', label: 'ACHIEVEMENTS' },
  ];

  if (authLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="bg-black/50 border border-white/20 rounded-lg p-10 text-center max-w-sm">
             <img src={bvLogoIcon} alt="BV" className="h-12 w-auto mx-auto mb-2 object-contain" />
             <img src={bvLogoText} alt="BV" className="h-8 w-auto mx-auto mb-4 object-contain" />
            <h2 className="font-display text-2xl tracking-wider text-foreground mb-2">Your Gaming Profile</h2>
            <p className="text-muted-foreground text-sm mb-6">
              Sign in to view your tournament history, match stats, XP and stats.
            </p>
            <Link to="/auth">
              <Button className="w-full gap-2 bg-secondary rounded-[5px] font-body font-bold uppercase">
                <LogIn className="h-4 w-4" />
                Sign In / Join Free
              </Button>
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const tier = getTier(totalXp);
  const currentTierIndex = TIER_CONFIG.findIndex((item) => item.label === tier.label);
  const nextTier = currentTierIndex >= 0 ? TIER_CONFIG[currentTierIndex + 1] ?? null : null;
  const xpToNextTier = nextTier ? Math.max(nextTier.min - totalXp, 0) : 0;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <h1 className="font-display text-2xl md:text-3xl tracking-wider text-foreground mb-4">PROFILE</h1>
        <div className="w-full mb-6" style={{ height: '2px', background: '#FFFFFF' }} />
      </div>

      {/* ═══ MAIN HERO AREA ═══ */}
      <div className="relative overflow-hidden py-4 md:py-8">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, hsl(217 90% 50% / 0.06) 0%, transparent 60%)' }} />
        <div className="relative container mx-auto px-4 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-6 lg:gap-10 items-center">

            {/* LEFT PANEL: Player Info */}
            <NotchedPanel variant="blue" label="PLAYER INFO" className="order-2 lg:order-1 w-full max-w-[271px] mx-auto">
              <div className="flex flex-col items-center gap-[19px] w-full">
                {/* Name / username / joined */}
                <div className="flex flex-col items-center w-full">
                  <div className="flex items-center justify-center gap-[5px]">
                    <p className="font-display font-bold text-[20px] leading-[25px] text-white text-center">
                      {profile.first_name && profile.last_name ? `${profile.first_name} ${profile.last_name}` : profile.display_name ?? profile.username}
                    </p>
                    {(profile as any).region && REGION_MAP[(profile as any).region] && (
                      REGION_MAP[(profile as any).region].code !== 'other' ? (
                        <img src={`https://flagcdn.com/w40/${REGION_MAP[(profile as any).region].code}.png`} alt={REGION_MAP[(profile as any).region].name} className="w-[30px] h-[15px] object-cover" />
                      ) : (
                        <span className="text-base">🌍</span>
                      )
                    )}
                  </div>
                  <p className="font-display font-medium text-[14px] leading-[18px] text-white text-center w-full">
                    {profile.username}
                  </p>
                  <p className="font-body font-normal text-[12px] leading-[15px] text-white text-center w-full">
                    joined {format(new Date(profile.created_at), 'MMM yyyy')}
                  </p>
                </div>

                {/* Divider */}
                <div className="w-full h-0 border-t border-white/20" />

                {/* Points & Earnings */}
                <div className="flex items-center gap-5">
                  <div className="flex flex-col items-center">
                    <p className="font-body font-bold text-[20px] leading-[26px] text-white text-center">{walletBalance.toLocaleString()}</p>
                    <p className="font-body font-normal text-[12px] leading-[15px] text-white text-center">Bright Points</p>
                  </div>
                  <div className="flex flex-col items-center">
                    <p className="font-body font-bold text-[20px] leading-[26px] text-white text-center">{totalEarningsAed.toLocaleString()}</p>
                    <p className="font-body font-normal text-[12px] leading-[15px] text-white text-center">Earnings (AED)</p>
                  </div>
                </div>

                {/* Divider */}
                <div className="w-full h-0 border-t border-white/20" />

                {/* Tier + XP */}
                <div className="flex flex-col items-start w-full gap-[5px]">
                  <div className="flex items-center justify-center gap-[5px] w-full">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex items-center gap-[5px] cursor-default">
                          <img src={tier.badge} alt={tier.label} className="h-5 w-5 object-contain" />
                          <p className={`font-display font-bold text-[24px] leading-[30px] text-center ${tier.css}`}>{tier.label}</p>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>{tier.label} Tier — earn more XP to rank up!</TooltipContent>
                    </Tooltip>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="flex items-center justify-center w-[22px] h-[22px] rounded-full border border-[#076BDD]"
                          style={{ background: '#003169' }}
                          aria-label="Open tier roadmap"
                        >
                          <span className="text-[11px] font-bold" style={{ color: '#076BDD' }}>?</span>
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="tier-roadmap-popover w-[280px] p-0">
                        <div className="tier-roadmap-panel">
                          <div className="tier-roadmap-header">
                            <p className="font-display text-[10px] tracking-[0.22em] text-muted-foreground">TIER ROADMAP</p>
                            <div className="flex items-center gap-1.5">
                              <img src={tier.badge} alt={tier.label} className="h-5 w-5 object-contain" />
                              <p className={`font-display text-sm tracking-[0.18em] ${tier.css}`}>{tier.label}</p>
                            </div>
                          </div>
                          <p className="tier-roadmap-status">
                            {nextTier ? <>{xpToNextTier.toLocaleString()} <XpIcon size={10} /> to {nextTier.label}</> : 'You have reached the highest tier'}
                          </p>
                          <div className="tier-roadmap-list">
                            {TIER_CONFIG.map((item, index) => {
                              const isCurrent = index === currentTierIndex;
                              const isCompleted = totalXp >= item.max;
                              const isNext = nextTier?.label === item.label;
                              return (
                                <div
                                  key={item.label}
                                  className={`tier-roadmap-item ${isCurrent ? 'is-current' : ''} ${isNext ? 'is-next' : ''}`.trim()}
                                >
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <img src={item.badge} alt={item.label} className="h-5 w-5 object-contain" />
                                      <p className={`font-display text-sm tracking-[0.16em] ${item.css}`}>{item.label}</p>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">{formatTierRange(item.min, item.max)}</p>
                                  </div>
                                  <span className="tier-roadmap-badge">
                                    {isCurrent ? 'Current' : isNext ? 'Next' : isCompleted ? 'Done' : 'Locked'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <p className="font-body font-bold text-[12px] leading-[15px] text-white text-center w-full">
                    {totalXp.toLocaleString()} XP
                  </p>
                  {/* XP bar */}
                  <div
                    className="w-full h-[8px] rounded-[5px] overflow-hidden"
                    style={{ background: '#000000', border: '1px solid #535353' }}
                  >
                    <div
                      className="h-full rounded-[5px]"
                      style={{
                        width: `${nextTier ? ((totalXp - tier.min) / (tier.max - tier.min)) * 100 : 100}%`,
                        background: '#076BDD',
                      }}
                    />
                  </div>
                  <p className="font-body font-bold text-[12px] leading-[15px] text-white text-center w-full">
                    {nextTier ? <>{xpToNextTier.toLocaleString()} XP to next Tier</> : <>MAX TIER</>}
                  </p>
                </div>
              </div>
            </NotchedPanel>

            {/* CENTER: Avatar + Orbital Rings */}
            <div className="flex flex-col items-center order-1 lg:order-2">
              <div className="relative flex items-center justify-center" style={{ width: 280, height: 280 }}>
                <div className="absolute rounded-full" style={{ width: 160, height: 160, background: 'radial-gradient(circle, hsl(217 90% 50% / 0.15) 0%, transparent 70%)', animation: 'pulse-ring 3s ease-in-out infinite' }} />
                <div className="orbital-ring orbital-ring-outer orbital-ring-dot" style={{ position: 'absolute', top: 0, left: 0 }} />
                <div className="orbital-ring orbital-ring-inner orbital-ring-dot-gold" style={{ position: 'absolute', top: 30, left: 30 }} />
                <div className="relative group cursor-pointer" onClick={() => setEditOpen(true)}>
                  <Avatar className="h-36 w-36 border-2 border-primary/40 shadow-[0_0_40px_hsl(217_90%_50%/0.3)]">
                    <AvatarImage src={profile.avatar_url ?? undefined} />
                    <AvatarFallback className="bg-muted text-primary font-display text-4xl">{profile.username?.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="absolute inset-0 rounded-full bg-background/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Settings className="h-6 w-6 text-primary" />
                  </div>
                  <span className="absolute bottom-2 right-2 w-3.5 h-3.5 rounded-full bg-success border-2 border-background" />
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: Performance */}
            <NotchedPanel variant="red" label="PERFORMANCE" className="order-3 w-full max-w-[271px] mx-auto">
              <div className="space-y-3 w-full">
                <div className="text-center py-2">
                  <p className="font-display text-3xl text-success">{overallStats.winRate}%</p>
                  <p className="text-[10px] text-muted-foreground font-display tracking-widest">WIN RATE</p>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                  <div className="text-center">
                    <p className="font-display text-lg text-primary">{overallStats.tournamentsWon}</p>
                    <p className="text-[10px] text-muted-foreground font-display tracking-widest">TOURNEYS WON</p>
                  </div>
                  <div className="text-center">
                    <p className="font-display text-lg text-success">{overallStats.totalWins}</p>
                    <p className="text-[10px] text-muted-foreground font-display tracking-widest">MATCHES WON</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-3">
                  <div className="text-center">
                    <p className="font-display text-lg text-foreground">{overallStats.totalMatches}</p>
                    <p className="text-[10px] text-muted-foreground font-display tracking-widest">PLAYED</p>
                  </div>
                  <div className="text-center">
                    <p className="font-display text-lg text-foreground">{overallStats.totalTournaments}</p>
                    <p className="text-[10px] text-muted-foreground font-display tracking-widest">TOURNEYS</p>
                  </div>
                  <div className="text-center">
                    <p className="font-display text-lg text-destructive">{overallStats.totalLosses}</p>
                    <p className="text-[10px] text-muted-foreground font-display tracking-widest">LOSSES</p>
                  </div>
                </div>
              </div>
            </NotchedPanel>
          </div>
        </div>
      </div>

      {/* Page content — Tabs */}
      <div className="mx-auto px-4 py-8" style={{ maxWidth: '1160px' }}>
        <div className="space-y-6">
          <div>
            <div className="flex items-start justify-center">
              {TAB_ITEMS.map(tab => {
                const isActive = activeTab === tab.value;
                return (
                  <button
                    key={tab.value}
                    onClick={() => setActiveTab(tab.value)}
                    className="flex items-center justify-center px-[10px] py-[10px] font-display text-[12px] leading-[15px] transition-colors"
                    style={{
                      background: isActive ? '#101010' : 'transparent',
                      borderBottom: isActive ? '2px solid #076BDD' : 'none',
                      borderRadius: isActive ? '5px 5px 0 0' : '0',
                      color: isActive ? '#076BDD' : '#FFFFFF',
                      fontWeight: isActive ? 900 : 700,
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <div className="w-full mb-6" style={{ height: '2px', background: '#FFFFFF' }} />
          </div>

          {/* ── Overview ── */}
          {activeTab === 'overview' && (
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.2) 0%, rgba(7,107,221,0.2) 100%), rgba(0,0,0,0.1)', backdropFilter: 'blur(2px)' }}>
              <div className="flex flex-col md:flex-row items-stretch gap-[10px]">
                {/* Performance by Game */}
                <div className="flex-1 flex flex-col items-start p-[20px] gap-[10px] rounded-[10px] min-w-0" style={{ background: 'rgba(0,0,0,0.2)' }}>
                  <h3 className="font-body font-bold text-[24px] leading-[31px] text-white uppercase w-full">PERFORMANCE BY GAME</h3>
                  {Object.keys(performanceByGame).length === 0 ? (
                    <>
                      <p className="font-body font-normal text-[14px] leading-[18px] text-white">No match data yet</p>
                      <Link to="/tournaments">
                        <button
                          className="flex items-center gap-[5px] px-[20px] py-[5px] rounded-[5px] font-body font-bold text-[16px] leading-[20px] uppercase text-white"
                          style={{ background: '#076BDD' }}
                        >
                          Start Competing
                          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="-rotate-90"><path d="M7 8L10 11L13 8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        </button>
                      </Link>
                    </>
                  ) : (
                    <div className="space-y-3 w-full">
                      {Object.entries(performanceByGame).map(([game, data]) => (
                        <div key={game} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                          <div className="flex items-center gap-3">
                            <div className="w-1 h-8 rounded-full" style={{ background: GAME_COLORS[game] ?? 'hsl(var(--primary))' }} />
                            <div>
                              <p className="font-body text-sm text-foreground">{game}</p>
                              <p className="text-[10px] text-muted-foreground">{data.played} matches</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-center">
                            <div>
                              <p className="font-display text-sm text-success">{data.wins}</p>
                              <p className="text-[9px] text-muted-foreground font-display tracking-widest">W</p>
                            </div>
                            <div>
                              <p className="font-display text-sm text-destructive">{data.losses}</p>
                              <p className="text-[9px] text-muted-foreground font-display tracking-widest">L</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Activity */}
                <div className="flex-1 flex flex-col items-start p-[20px] gap-[10px] rounded-[10px] min-w-0" style={{ background: 'rgba(0,0,0,0.2)' }}>
                  <h3 className="font-body font-bold text-[24px] leading-[31px] text-white uppercase w-full">RECENT ACTIVITY</h3>
                  {unifiedActivity.length === 0 ? (
                    <>
                      <p className="font-body font-normal text-[14px] leading-[18px] text-white">No match data yet</p>
                    </>
                  ) : (
                    <div className="space-y-3 w-full">
                      {paginatedActivity.map(entry => {
                        const cfg = ACTION_CONFIG[entry.type];
                        const Icon = cfg?.icon ?? Activity;
                        return (
                          <div key={entry.id} className="flex items-center gap-3">
                            <div className={`p-1.5 rounded-lg bg-white/5 ${cfg?.color ?? 'text-muted-foreground'}`}>
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-body truncate">{entry.label}</p>
                              {entry.detail && <p className="text-xs text-muted-foreground">{entry.detail}</p>}
                            </div>
                            <span className="text-xs text-muted-foreground flex-shrink-0">
                              {format(new Date(entry.date), 'MMM d')}
                            </span>
                          </div>
                        );
                      })}
                      {totalActivityPages > 1 && (
                        <PaginationControls current={activityPage} total={totalActivityPages} onPageChange={setActivityPage} />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Tournament History ── */}
          {activeTab === 'tournaments' && (
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.2) 0%, rgba(7,107,221,0.2) 100%), rgba(0,0,0,0.1)', backdropFilter: 'blur(2px)' }}>
              <div className="rounded-[10px] p-[20px]" style={{ background: 'rgba(0,0,0,0.2)' }}>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : tournamentStats.length === 0 ? (
                  <div className="py-12 text-center">
                    <Trophy className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
                    <p className="text-muted-foreground">No tournament history yet</p>
                    <Link to="/tournaments">
                      <Button className="mt-4 bg-[#076BDD] rounded-[5px] font-body font-bold uppercase text-sm px-6">
                        START COMPETING <span className="ml-1">&gt;</span>
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {paginatedTournaments.map(stat => {
                      const statusColor = stat.tournament.status === 'finalized' ? 'text-success border-success/30 bg-success/10'
                        : stat.tournament.status === 'started' ? 'text-primary border-primary/30 bg-primary/10'
                        : 'text-muted-foreground border-white/10 bg-white/5';
                      return (
                        <div key={stat.tournament_id} className="bg-black/50 border border-white/20 rounded-lg hover:border-primary/30 transition-colors py-4 px-5">
                          <div className="flex items-center gap-4">
                            <div
                              className="w-1 self-stretch rounded-full flex-shrink-0"
                              style={{ background: GAME_COLORS[stat.tournament.game] ?? 'hsl(var(--primary))' }}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                                <h3 className="font-semibold text-sm font-body truncate">{stat.tournament.name}</h3>
                                <Badge className={`text-[10px] border ${statusColor}`}>
                                  {stat.tournament.status}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">{stat.tournament.game}</p>
                            </div>
                            <div className="flex items-center gap-5 flex-shrink-0 text-center">
                              {stat.final_position && (
                                <div>
                                  <p className="font-display text-lg text-accent">#{stat.final_position}</p>
                                  <p className="text-[10px] text-muted-foreground">Position</p>
                                </div>
                              )}
                              <div>
                                <p className="font-display text-lg text-success">{stat.matches_won}</p>
                                <p className="text-[10px] text-muted-foreground">Wins</p>
                              </div>
                              <div>
                                <p className="font-display text-lg text-destructive">{stat.matches_lost}</p>
                                <p className="text-[10px] text-muted-foreground">Losses</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {totalTournamentPages > 1 && (
                      <PaginationControls current={tournamentPage} total={totalTournamentPages} onPageChange={setTournamentPage} />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Game IDs ── */}
          {activeTab === 'gameids' && (
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.2) 0%, rgba(7,107,221,0.2) 100%), rgba(0,0,0,0.1)', backdropFilter: 'blur(2px)' }}>
              <div className="rounded-[10px] p-[20px]" style={{ background: 'rgba(0,0,0,0.2)' }}>
                <h3 className="font-body font-bold text-2xl leading-[31px] text-white mb-2">In-Game Usernames</h3>
                <p className="text-xs text-muted-foreground mb-4">Save your IGN for each game. It will be pre-filled when you join a tournament.</p>
                <div className="space-y-4">
                  {SUPPORTED_GAMES.map((game) => {
                    const isValorant = game.toLowerCase().includes('valorant');
                    const savedValue = gameIds[game] ?? '';
                    const riotName = isValorant ? (savedValue.includes('#') ? savedValue.split('#')[0] : savedValue) : '';
                    const riotTag = isValorant ? (savedValue.includes('#') ? savedValue.split('#').slice(1).join('#') : '') : '';

                    if (isValorant) {
                      return (
                        <div key={game} className="space-y-2">
                          <Label className="text-xs text-muted-foreground">{game}</Label>
                          <div className="flex items-end gap-2">
                            <div className="flex-1 space-y-1">
                              <Label className="text-[10px] text-muted-foreground/70">Riot ID</Label>
                              <Input
                                placeholder="PlayerName"
                                value={riotName}
                                onChange={(e) => {
                                  const newVal = riotTag ? `${e.target.value}#${riotTag}` : e.target.value;
                                  setGameIds(prev => ({ ...prev, [game]: newVal }));
                                }}
                                className="bg-black/20 border-white/30"
                                maxLength={30}
                              />
                            </div>
                            <span className="pb-2 text-muted-foreground font-display text-lg">#</span>
                            <div className="w-28 space-y-1">
                              <Label className="text-[10px] text-muted-foreground/70">Tagline</Label>
                              <Input
                                placeholder="1234"
                                value={riotTag}
                                onChange={(e) => {
                                  const tag = e.target.value.replace(/^#/, '');
                                  const newVal = riotName ? `${riotName}#${tag}` : tag ? `#${tag}` : '';
                                  setGameIds(prev => ({ ...prev, [game]: newVal }));
                                }}
                                className="bg-black/20 border-white/30"
                                maxLength={10}
                              />
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={savingGameId === game}
                              onClick={() => handleSaveGameId(game)}
                              className="border-white/20"
                            >
                              {savingGameId === game ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            </Button>
                          </div>
                          <p className="text-[10px] text-muted-foreground/60">
                            Your Riot ID looks like <span className="font-body text-foreground/70">Name#Tag</span>. Players can change their tagline, so always confirm.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div key={game} className="flex items-center gap-3">
                        <div className="flex-1 space-y-1">
                          <Label className="text-xs text-muted-foreground">{game}</Label>
                          <Input
                            placeholder={`Your ${game} username`}
                            value={gameIds[game] ?? ''}
                            onChange={(e) => setGameIds(prev => ({ ...prev, [game]: e.target.value }))}
                            className="bg-black/20 border-white/30"
                            maxLength={50}
                          />
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-5 border-white/20"
                          disabled={savingGameId === game}
                          onClick={() => handleSaveGameId(game)}
                        >
                          {savingGameId === game ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── Achievements ── */}
          {activeTab === 'achievements' && (
            <div className="w-full rounded-[10px] p-[10px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.2) 0%, rgba(7,107,221,0.2) 100%), rgba(0,0,0,0.1)', backdropFilter: 'blur(2px)' }}>
              <div className="rounded-[10px] p-[20px]" style={{ background: 'rgba(0,0,0,0.2)' }}>
                <div className="flex flex-col items-center justify-center h-40 gap-3">
                  <Medal className="h-10 w-10 text-muted-foreground/30" />
                  <p className="text-muted-foreground text-sm">Coming Soon</p>
                  <p className="text-xs text-muted-foreground/60">Track your milestones and unlock badges as you compete.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="bg-card border-border/40">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">Edit Profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>First Name</Label>
                <Input
                  value={editForm.first_name}
                  onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))}
                  placeholder="First name"
                  className="bg-black/20 border-white/30"
                  maxLength={50}
                />
              </div>
              <div className="space-y-2">
                <Label>Last Name</Label>
                <Input
                  value={editForm.last_name}
                  onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))}
                  placeholder="Last name"
                  className="bg-black/20 border-white/30"
                  maxLength={50}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Bio</Label>
              <Textarea
                value={editForm.bio}
                onChange={e => setEditForm(f => ({ ...f, bio: e.target.value }))}
                placeholder="Tell others about yourself..."
                className="bg-black/20 border-white/30 resize-none"
                rows={3}
              />
            </div>
            <div className="space-y-3">
              <Label htmlFor="avatar-photo">Upload Photo</Label>
              <Input
                id="avatar-photo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                className="cursor-pointer bg-black/20 border-white/30 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground hover:file:opacity-90"
              />
              <p className="text-xs text-muted-foreground">JPG, PNG, or WebP up to 2MB.</p>
              {(avatarFile || editForm.avatar_url) ? (
                <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-3">
                  <Avatar className="h-12 w-12 border border-white/20">
                    <AvatarImage src={avatarPreviewUrl ?? editForm.avatar_url ?? undefined} />
                    <AvatarFallback className="bg-muted text-xs">
                      {(profile?.username ?? user?.email ?? 'U').charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{avatarFile ? avatarFile.name : 'Current photo'}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {avatarFile ? 'New photo will be uploaded when you save.' : 'Your current profile photo'}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} className="border-white/20">Cancel</Button>
            <Button className="bg-secondary rounded-[5px] font-body font-bold uppercase" onClick={handleSaveProfile} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {rawAvatarUrl && (
        <AvatarCropDialog
          open={cropDialogOpen}
          imageSrc={rawAvatarUrl}
          onCropComplete={handleCropComplete}
          onCancel={handleCropCancel}
        />
      )}
    </Layout>
  );
}
