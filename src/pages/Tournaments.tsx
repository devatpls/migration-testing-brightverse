import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { FeaturedTournamentCard } from '@/components/home/FeaturedTournamentCard';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { PlatformLogo } from '@/components/platform/PlatformLogo';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Trophy, Users, Calendar, Gamepad2, Clock, Loader2,
  ChevronRight, Zap, Star, Archive, Search, User
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useOnboardingRedirect } from '@/hooks/useOnboardingRedirect';
import { format } from 'date-fns';
import { useCountdown } from '@/hooks/useCountdown';
import gameFc25 from '@/assets/game-fc25.jpg';
import gameFc26 from '@/assets/game-fc26.webp';
import gameTekken from '@/assets/cover-tekken8.webp';
import gameValorant from '@/assets/cover-valorant.webp';
import iconTrophy from '@/assets/icon-trophy.svg';
import { BpIcon } from '@/components/BpIcon';
import iconClock from '@/assets/icon-clock.svg';
import iconUsers from '@/assets/icon-users.svg';
// Ribbon & background PNGs replaced with inline SVGs

interface Tournament {
  id: string;
  name: string;
  description: string | null;
  game: string;
  platform?: string | null;
  tournament_type: string;
  status: string;
  max_participants: number | null;
  start_date: string | null;
  created_at: string;
  cover_image_url: string | null;
  prize_1st_aed: number | null;
  prize_1st_points: number | null;
  prize_2nd_aed: number | null;
  prize_2nd_points: number | null;
  prize_3rd_aed: number | null;
  prize_3rd_points: number | null;
  entry_fee_aed: number;
  entry_fee_points: number;
  participant_count?: number;
  check_in_minutes?: number;
}

function getTotalPrize(t: Tournament) {
  const points = (t.prize_1st_points ?? 0) + (t.prize_2nd_points ?? 0) + (t.prize_3rd_points ?? 0);
  const aed = (t.prize_1st_aed ?? 0) + (t.prize_2nd_aed ?? 0) + (t.prize_3rd_aed ?? 0);
  return { points, aed, hasPrize: points > 0 || aed > 0 };
}

const SUPPORTED_GAMES = ['EA SPORTS FC™ 25', 'EA SPORTS FC™ 26', 'Tekken 8', 'Valorant 1v1'] as const;

const GAME_IMAGES: Record<string, string> = {
  'EA SPORTS FC™ 25': gameFc25,
  'EA SPORTS FC 25': gameFc25,
  'EA SPORTS FC™ 26': gameFc26,
  'EA SPORTS FC 26': gameFc26,
  'Tekken 8': gameTekken,
  'Valorant 1v1': gameValorant,
  'Valorant': gameValorant,
};

function getGameImage(game: string): string {
  if (GAME_IMAGES[game]) return GAME_IMAGES[game];
  const lower = game.toLowerCase();
  if (lower.includes('fc') || lower.includes('football') || lower.includes('soccer')) return gameFc25;
  if (lower.includes('tekken')) return gameTekken;
  if (lower.includes('valorant')) return gameValorant;
  return gameFc25;
}

const statusLabels: Record<string, string> = {
  draft: 'Draft',
  open: 'Open',
  started: 'Live',
  finalized: 'Completed',
  archived: 'Archived',
};

const getTournamentSortPriority = (status: string) => {
  if (status === 'started' || status === 'open') return 0;
  if (status === 'finalized') return 2;
  return 1;
};

const sortTournamentsByStatusThenCreated = (items: Tournament[]) =>
  [...items].sort((a, b) => {
    const priorityDifference = getTournamentSortPriority(a.status) - getTournamentSortPriority(b.status);
    if (priorityDifference !== 0) return priorityDifference;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

// ─── Hero Banner for featured tournament ─────────────────────────────────────
function HeroBanner({ tournament, avatars, participantCount, isParticipant, checkedIn = false, checkInOpen = false }: {
  tournament: Tournament;
  avatars: { avatar_url: string | null }[];
  participantCount: number;
  isParticipant: boolean;
  checkedIn?: boolean;
  checkInOpen?: boolean;
}) {
  const coverImg = (tournament as any).cover_crops?.featured || tournament.cover_image_url || getGameImage(tournament.game);
  const { formatted, isExpired } = useCountdown(tournament.start_date);
  const totalPrizeBP = (tournament.prize_1st_points ?? 0) + (tournament.prize_2nd_points ?? 0) + (tournament.prize_3rd_points ?? 0);
  const totalPrizeAED = (tournament.prize_1st_aed ?? 0) + (tournament.prize_2nd_aed ?? 0) + (tournament.prize_3rd_aed ?? 0);
  const prizeContent = (() => {
    const parts: React.ReactNode[] = [];
    if (totalPrizeBP > 0) parts.push(<span key="bp" className="inline-flex items-center gap-0.5"><BpIcon size={14} />{totalPrizeBP}</span>);
    if (totalPrizeAED > 0) parts.push(<span key="aed">{totalPrizeAED} AED</span>);
    if (parts.length === 0) return <span>Glory Only</span>;
    return parts.reduce<React.ReactNode[]>((acc, part, i) => {
      if (i > 0) acc.push(<span key={`sep-${i}`}> + </span>);
      acc.push(part);
      return acc;
    }, []);
  })();
  const feeContent = (() => {
    const parts: React.ReactNode[] = [];
    if (tournament.entry_fee_points > 0) parts.push(<span key="bp" className="inline-flex items-center gap-0.5"><BpIcon size={12} />{tournament.entry_fee_points}</span>);
    if (tournament.entry_fee_aed > 0) parts.push(<span key="aed">{tournament.entry_fee_aed} AED</span>);
    if (parts.length === 0) return <span>FREE</span>;
    return parts.reduce<React.ReactNode[]>((acc, part, i) => {
      if (i > 0) acc.push(<span key={`sep-${i}`}> + </span>);
      acc.push(part);
      return acc;
    }, []);
  })();
  const maxSlots = tournament.max_participants ?? 64;
  const slotsAvailable = maxSlots - participantCount;
  const fillPct = Math.min(100, (participantCount / maxSlots) * 100);
  const dateStr = tournament.start_date ? format(new Date(tournament.start_date), "EEE, dd MMM · HH:mm") : '';

  const isCompleted = ['finalized', 'cancelled', 'archived'].includes(tournament.status);
  const isLive = tournament.status === 'started';
  const accent = isCompleted ? '#4A4A4A' : isLive ? '#076BDD' : '#FF0000';

  const showAvatars = Math.min(6, participantCount);
  const overflow = participantCount > 6 ? participantCount - 6 : 0;

  const canCheckIn = isParticipant && checkInOpen && !checkedIn;
  const isEntryDisabled = isLive && !isParticipant;

  return (
    <Link to={`/tournaments/${tournament.id}`} className="block mb-10">
      <div
        className="relative max-w-[1160px] w-full mx-auto overflow-hidden flex justify-center"
        style={{ height: '481px' }}
      >
        <div className="relative" style={{ width: '1140px', height: '481px', flexShrink: 0 }}>
        {/* SVG background shape with notched cutout */}
        <svg width="1140" height="481" viewBox="0 0 1140 481" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
          <foreignObject x="-4" y="-4" width="1148" height="489">
            <div style={{ backdropFilter: 'blur(2px)', clipPath: 'url(#bgblur_clip)', height: '100%', width: '100%' }} />
          </foreignObject>
          <path
            d="M291.529 0.5H1130C1135.25 0.5 1139.5 4.7533 1139.5 10V471C1139.5 476.247 1135.25 480.5 1130 480.5H10C4.75331 480.5 0.5 476.247 0.5 471V84.5C0.500004 79.2533 4.7533 75 10 75H234.602C238.252 74.9999 241.64 73.1039 243.55 69.9932L283.433 5.0293C285.161 2.21487 288.227 0.5 291.529 0.5Z"
            fill={`url(#hero_fill_${tournament.id})`}
            fillOpacity="0.2"
            stroke={`url(#hero_stroke_${tournament.id})`}
          />
          <defs>
            <clipPath id="bgblur_clip" transform="translate(4 4)">
              <path d="M291.529 0.5H1130C1135.25 0.5 1139.5 4.7533 1139.5 10V471C1139.5 476.247 1135.25 480.5 1130 480.5H10C4.75331 480.5 0.5 476.247 0.5 471V84.5C0.500004 79.2533 4.7533 75 10 75H234.602C238.252 74.9999 241.64 73.1039 243.55 69.9932L283.433 5.0293C285.161 2.21487 288.227 0.5 291.529 0.5Z" />
            </clipPath>
            <linearGradient id={`hero_fill_${tournament.id}`} x1="570" y1="0" x2="570" y2="481" gradientUnits="userSpaceOnUse">
              <stop stopColor={accent} />
              <stop offset="1" stopColor="#000000" />
            </linearGradient>
            <linearGradient id={`hero_stroke_${tournament.id}`} x1="570" y1="481" x2="570" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4A4A4A" />
              <stop offset="1" stopColor={accent} />
            </linearGradient>
          </defs>
        </svg>

        {/* Prize ribbon (top-left) */}
        <div
          className="absolute top-0 left-0 flex items-center gap-[8px] px-4 z-10"
          style={{ width: '261px', height: '60px' }}
        >
          <svg width="261" height="60" viewBox="0 0 261 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <path fillRule="evenodd" clipRule="evenodd" d="M250.458 0C258.277 0 263.071 8.56888 258.98 15.2319L234.731 54.7319C232.912 57.6945 229.685 59.5 226.209 59.5H10C4.47715 59.5 0 55.0228 0 49.5V10C0 4.47715 4.47715 0 10 0H250.458Z" fill={accent}/>
          </svg>
          <img src={iconTrophy} alt="" className="w-[30px] h-[30px] relative z-10" />
          <span className="text-white text-2xl font-bold font-body leading-[31px] relative z-10 inline-flex items-center gap-1">{prizeContent}</span>
        </div>

        {/* Countdown (top-right of ribbon area) */}
        {!isCompleted && (
          <div className="absolute left-[295px] top-[15px] flex items-center gap-[5px]">
            <img src={iconClock} alt="" className="w-[30px] h-[30px]" />
            <span className="text-white text-2xl font-bold font-body leading-[31px] text-right">
              {isExpired ? (isLive ? 'LIVE' : 'Starting Soon') : formatted}
            </span>
          </div>
        )}

        {/* Cover image (right side) */}
        <div
          className="absolute rounded-[5px] overflow-hidden"
          style={{ left: '556px', top: '17.5px', width: '564px', height: '448px' }}
        >
          <img src={coverImg} alt={tournament.name} className="w-full h-full object-cover" />

          {/* Game + platform badge */}
          <div
            className="absolute left-0 bottom-0 flex items-center gap-[5px] p-[5px] rounded-tr-[5px]"
            style={{ background: '#700000', border: `1px solid ${accent}`, height: '38px' }}
          >
            <span className="text-white text-xl font-bold font-body leading-[26px]">{tournament.game}</span>
            <div className="flex items-center justify-center px-[5px] py-px rounded-[5px]" style={{ background: accent }}>
              <PlatformLogo platform={tournament.platform} size="sm" />
            </div>
          </div>

          {/* Status badge (top-right of image) */}
          <div
            className="absolute right-[6px] top-[6px] flex items-center justify-center px-2.5 py-[5px] rounded-[5px]"
            style={{ background: accent }}
          >
            <span className="text-white text-2xl font-bold font-body leading-[31px]">
              {statusLabels[tournament.status] || tournament.status}
            </span>
          </div>
        </div>

        {/* Left content — Frame 262 */}
        <div className="absolute left-[16px] top-[91.5px] flex flex-col gap-[10px]" style={{ width: '514px' }}>
          {/* Frame 269 — top info block */}
          <div className="flex flex-col gap-[10px]" style={{ width: '514px' }}>
            {/* Frame 259 — padded content */}
            <div className="flex flex-col gap-[20px] px-[10px]" style={{ width: '514px' }}>
              {/* Date */}
              {dateStr && (
                <span className="text-white text-base font-normal font-body leading-5" style={{ width: '494px' }}>{dateStr}</span>
              )}

              {/* Title */}
              <h2 className="text-white text-[40px] font-bold font-body leading-[100%]" style={{ width: '494px' }}>{tournament.name}</h2>

              {/* Description */}
              {tournament.description && (
                <p className="text-white text-xl font-normal font-body leading-[26px] line-clamp-2" style={{ width: '494px' }}>{tournament.description}</p>
              )}

              {/* Entry fee + Join — Frame 240 */}
              {!isCompleted && canCheckIn ? (
                <div
                  className="h-7 flex items-center justify-center rounded-[10px]"
                  style={{
                    width: '255px',
                    background: '#076BDD',
                    border: '1px solid #076BDD',
                    boxShadow: '0px 0px 10px rgba(7, 107, 221, 0.5)',
                  }}
                >
                  <span className="text-white text-sm font-bold font-body leading-[18px]">
                    Check In {formatted}
                  </span>
                </div>
              ) : !isCompleted && isParticipant && checkedIn ? (
                <div className="flex flex-col items-start" style={{ width: '255px' }}>
                  <span className="text-white text-[10px] font-bold font-body leading-[13px] text-center w-[128px]">ENTRY FEE</span>
                  <div
                    className="h-7 flex items-center rounded-[10px] overflow-hidden"
                    style={{
                      width: '255px',
                      background: `linear-gradient(180deg, rgba(102,102,102,0.5) 0%, rgba(0,0,0,0.5) 100%), ${accent}`,
                      backgroundBlendMode: 'hard-light, normal',
                      border: '1px solid #FFFFFF',
                      boxShadow: `0px 0px 10px ${accent}`,
                    }}
                  >
                    <div className="h-7 flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white" style={{ width: '127.5px' }}>
                      <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
                    </div>
                    <div className="h-7 flex items-center justify-center p-[5px]" style={{ width: '127.5px' }}>
                      <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">Checked In ✓</span>
                    </div>
                  </div>
                </div>
              ) : !isCompleted && isParticipant ? (
                <div className="flex flex-col items-start" style={{ width: '255px' }}>
                  <span className="text-white text-[10px] font-bold font-body leading-[13px] text-center w-[128px]">ENTRY FEE</span>
                  <div
                    className="h-7 flex items-center rounded-[10px] overflow-hidden"
                    style={{
                      width: '255px',
                      background: `linear-gradient(180deg, rgba(102,102,102,0.5) 0%, rgba(0,0,0,0.5) 100%), ${accent}`,
                      backgroundBlendMode: 'hard-light, normal',
                      border: '1px solid #FFFFFF',
                      boxShadow: `0px 0px 10px ${accent}`,
                    }}
                  >
                    <div className="h-7 flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white" style={{ width: '127.5px' }}>
                      <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
                    </div>
                    <div className="h-7 flex items-center justify-center p-[5px]" style={{ width: '127.5px' }}>
                      <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">Joined ✓</span>
                    </div>
                  </div>
                </div>
              ) : !isCompleted && (
                <div className="flex flex-col items-start" style={{ width: '255px' }}>
                  <span className="text-white text-[10px] font-bold font-body leading-[13px] text-center w-[128px]">ENTRY FEE</span>
                  <div
                    className="h-7 flex items-center rounded-[10px] overflow-hidden"
                    style={{
                      width: '255px',
                      background: `linear-gradient(180deg, rgba(102,102,102,0.5) 0%, rgba(0,0,0,0.5) 100%), ${accent}`,
                      backgroundBlendMode: 'hard-light, normal',
                      border: '1px solid #FFFFFF',
                      boxShadow: `0px 0px 10px ${accent}`,
                    }}
                  >
                    <div className="h-7 flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white" style={{ width: '127.5px' }}>
                      <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
                    </div>
                    <div className="h-7 flex items-center justify-center p-[5px]" style={{ width: '127.5px', opacity: isEntryDisabled ? 0.4 : 1 }}>
                      <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">
                        {isLive && !isParticipant ? 'Tournament Live' : 'Join'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Player count + progress bar — Frame 184 */}
              <div className="flex flex-col gap-[5px]" style={{ width: '494px' }}>
                <div className="h-5 relative" style={{ width: '494px' }}>
                  <img src={iconUsers} alt="" className="w-5 h-5 absolute left-0 top-0" style={{ transform: 'matrix(-1, 0, 0, 1, 0, 0)' }} />
                  <span className="absolute left-7 top-[5px] text-white text-[10px] font-bold font-body leading-[13px]">{participantCount} / {maxSlots} Players</span>
                </div>
                <div className="h-1 flex items-start bg-black border border-white/20" style={{ width: '494px' }}>
                  <div className="h-1 transition-all duration-500" style={{ width: `${fillPct}%`, background: accent }} />
                </div>
              </div>
            </div>
          </div>

          {/* Frame 224 — Footer: avatars + slots */}
          <div className="flex items-center gap-[10px] p-[10px]" style={{ width: '514px', height: '57px' }}>
            {/* Avatar stack */}
            <div className="relative flex items-center" style={{ width: '159px', height: '30px' }}>
              {Array.from({ length: showAvatars }).map((_, i) => {
                const avatar = avatars[i];
                return (
                  <div
                    key={i}
                    className="w-[30px] h-[30px] rounded-full border border-black absolute overflow-hidden"
                    style={{ left: `${i * 22}px`, backgroundColor: `hsl(${(i * 70 + 200) % 360} 40% 40%)` }}
                  >
                    {avatar?.avatar_url && <img src={avatar.avatar_url} alt="" className="w-full h-full object-cover" />}
                  </div>
                );
              })}
              {overflow > 0 && (
                <div
                  className="w-[30px] h-[30px] rounded-full border border-black absolute flex items-center justify-center"
                  style={{ left: `${showAvatars * 22}px`, background: accent }}
                >
                  <span className="text-white text-sm font-bold font-body leading-[18px]">+{overflow}</span>
                </div>
              )}
            </div>

            {!isCompleted && slotsAvailable > 0 && (
              <span className="text-white text-xl font-bold font-body leading-[26px] text-right">
                {slotsAvailable} Slots Available
              </span>
            )}
          </div>
        </div>
        </div>
      </div>
    </Link>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Tournaments() {
  useOnboardingRedirect();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [archivedTournaments, setArchivedTournaments] = useState<Tournament[]>([]);
  const [myTournaments, setMyTournaments] = useState<Tournament[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingArchived, setIsLoadingArchived] = useState(false);
  const [isLoadingMy, setIsLoadingMy] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchParams] = useSearchParams();
  const initialGame = searchParams.get('game') || 'all';
  const [gameFilter, setGameFilter] = useState<string>(initialGame);
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [feeFilter, setFeeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'my' | 'archive'>('overview');
  const [stats, setStats] = useState({ matches: 0, tournaments: 0, players: 0 });
  const [participantAvatars, setParticipantAvatars] = useState<Record<string, { avatar_url: string | null }[]>>({});
  const [myTournamentIds, setMyTournamentIds] = useState<Set<string>>(new Set());
  const [myCheckedIn, setMyCheckedIn] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const urlGame = searchParams.get('game') || 'all';
    setGameFilter(urlGame);
  }, [searchParams]);

  useEffect(() => {
    fetchAll();
  }, [location.key]);

  useEffect(() => {
    if (activeTab === 'archive' && archivedTournaments.length === 0) {
      fetchArchived();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'my' && myTournaments.length === 0 && user) {
      fetchMyTournaments();
    }
  }, [activeTab, user]);

  const fetchAvatarsForTournaments = async (tournamentIds: string[]) => {
    if (tournamentIds.length === 0) return {};

    const { data: participants } = await supabase
      .from('participants')
      .select('tournament_id, user_id')
      .in('tournament_id', tournamentIds);

    const userIdsByTournament: Record<string, string[]> = {};
    (participants ?? []).forEach(p => {
      if (!userIdsByTournament[p.tournament_id]) userIdsByTournament[p.tournament_id] = [];
      if (userIdsByTournament[p.tournament_id].length < 5) userIdsByTournament[p.tournament_id].push(p.user_id);
    });

    const allUserIds = [...new Set(Object.values(userIdsByTournament).flat())];
    if (allUserIds.length === 0) return {};

    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, avatar_url')
      .in('user_id', allUserIds);

    const profileMap: Record<string, string | null> = {};
    (profiles ?? []).forEach(p => { profileMap[p.user_id] = p.avatar_url; });

    const result: Record<string, { avatar_url: string | null }[]> = {};
    for (const [tid, uids] of Object.entries(userIdsByTournament)) {
      result[tid] = uids.map(uid => ({ avatar_url: profileMap[uid] ?? null }));
    }
    return result;
  };

  const fetchAll = async () => {
    setIsLoading(true);

    const [tournamentsRes, matchesRes, playersRes, myParticipationsRes] = await Promise.all([
      supabase.from('tournaments').select('*').neq('status', 'draft').neq('status', 'archived').order('created_at', { ascending: false }),
      supabase.from('matches').select('id', { count: 'exact', head: true }),
      supabase.from('participants').select('user_id', { count: 'exact', head: true }),
      user ? supabase.from('participants').select('tournament_id, checked_in').eq('user_id', user.id) : Promise.resolve({ data: [] }),
    ]);

    const tournamentsData = tournamentsRes.data ?? [];
    const myParts = (myParticipationsRes.data ?? []) as any[];
    setMyTournamentIds(new Set(myParts.map((p: any) => p.tournament_id)));
    const checkedInMap: Record<string, boolean> = {};
    myParts.forEach((p: any) => { checkedInMap[p.tournament_id] = p.checked_in ?? false; });
    setMyCheckedIn(checkedInMap);

    const tournamentsWithCounts = await Promise.all(
      tournamentsData.map(async (t) => {
        const { count } = await supabase
          .from('participants')
          .select('*', { count: 'exact', head: true })
          .eq('tournament_id', t.id);
        return { ...t, participant_count: count ?? 0 };
      })
    );

    setTournaments(sortTournamentsByStatusThenCreated(tournamentsWithCounts));
    setStats({
      matches: matchesRes.count ?? 0,
      tournaments: tournamentsData.length,
      players: playersRes.count ?? 0,
    });

    // Fetch avatars
    const avatars = await fetchAvatarsForTournaments(tournamentsData.map(t => t.id));
    setParticipantAvatars(prev => ({ ...prev, ...avatars }));

    setIsLoading(false);
  };

  const fetchArchived = async () => {
    setIsLoadingArchived(true);
    const { data } = await supabase
      .from('tournaments')
      .select('*')
      .eq('status', 'archived')
      .order('updated_at', { ascending: false });

    const archivedData = data ?? [];
    const withCounts = await Promise.all(
      archivedData.map(async (t) => {
        const { count } = await supabase
          .from('participants')
          .select('*', { count: 'exact', head: true })
          .eq('tournament_id', t.id);
        return { ...t, participant_count: count ?? 0 } as Tournament;
      })
    );
    setArchivedTournaments(withCounts);

    const avatars = await fetchAvatarsForTournaments(archivedData.map(t => t.id));
    setParticipantAvatars(prev => ({ ...prev, ...avatars }));

    setIsLoadingArchived(false);
  };

  const fetchMyTournaments = async () => {
    if (!user) return;
    setIsLoadingMy(true);

    const { data: participantData } = await supabase
      .from('participants')
      .select('tournament_id')
      .eq('user_id', user.id);

    const tournamentIds = (participantData ?? []).map(p => p.tournament_id);

    if (tournamentIds.length === 0) {
      setMyTournaments([]);
      setIsLoadingMy(false);
      return;
    }

    const { data: tournamentData } = await supabase
      .from('tournaments')
      .select('*')
      .in('id', tournamentIds)
      .neq('status', 'archived')
      .order('created_at', { ascending: false });

    const withCounts = await Promise.all(
      (tournamentData ?? []).map(async (t) => {
        const { count } = await supabase
          .from('participants')
          .select('*', { count: 'exact', head: true })
          .eq('tournament_id', t.id);
        return { ...t, participant_count: count ?? 0 } as Tournament;
      })
    );

    setMyTournaments(withCounts);

    const avatars = await fetchAvatarsForTournaments(withCounts.map(t => t.id));
    setParticipantAvatars(prev => ({ ...prev, ...avatars }));

    setIsLoadingMy(false);
  };

  const filteredTournaments = sortTournamentsByStatusThenCreated(
    tournaments.filter((t) => {
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesGame = gameFilter === 'all' || t.game === gameFilter;
      const matchesPlatform = platformFilter === 'all' || t.platform === platformFilter;
      const isFree = t.entry_fee_aed === 0 && t.entry_fee_points === 0;
      const matchesFee = feeFilter === 'all'
        || (feeFilter === 'free' && isFree)
        || (feeFilter === 'paid_bp' && t.entry_fee_points > 0 && t.entry_fee_aed === 0)
        || (feeFilter === 'paid_aed' && t.entry_fee_aed > 0)
        || (feeFilter === 'paid' && !isFree);
      const matchesSearch = searchQuery === '' || t.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesStatus && matchesGame && matchesPlatform && matchesFee && matchesSearch;
    })
  );

  const myActive = myTournaments.filter(t => ['open', 'started', 'draft'].includes(t.status));
  const myPast = myTournaments.filter(t => ['finalized', 'cancelled'].includes(t.status));

  const featured = filteredTournaments.find(t => t.status === 'open' || t.status === 'started')
    ?? filteredTournaments[0];

  const rest = filteredTournaments;

  const tabs: { key: 'overview' | 'my' | 'archive'; label: string; icon?: typeof Archive; visible: boolean }[] = [
    { key: 'overview', label: 'Overview', visible: true },
    { key: 'my', label: 'My Tournaments', icon: User, visible: !!user },
    { key: 'archive', label: 'Archive', icon: Archive, visible: !!isAdmin },
  ];

  const visibleTabs = tabs.filter(t => t.visible);
  const showTabBar = visibleTabs.length > 1;

  const renderCard = (t: Tournament, index = 0) => {
    const isParticipant = myTournamentIds.has(t.id);
    const checkInMinutes = (t as any).check_in_minutes ?? 30;
    const startTime = t.start_date ? new Date(t.start_date).getTime() : 0;
    const checkInOpen = t.status === 'open' && !!t.start_date && Date.now() >= startTime - checkInMinutes * 60000 && Date.now() <= startTime;
    const delay = `${Math.min(index * 90, 700)}ms`;
    return (
      <div key={t.id} className="animate-stagger-in" style={{ animationDelay: delay }}>
        <FeaturedTournamentCard
          tournament={t}
          participantCount={t.participant_count ?? 0}
          participantAvatars={participantAvatars[t.id] ?? []}
          isParticipant={isParticipant}
          checkedIn={myCheckedIn[t.id] ?? false}
          checkInOpen={checkInOpen}
        />
      </div>
    );
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 animate-fade-in">

        {/* Page title */}
        <h1 className="font-display text-2xl md:text-3xl tracking-wider text-foreground mb-4">TOURNAMENTS</h1>

        {showTabBar && (
          <div className="flex gap-0">
            {visibleTabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-[10px] py-[10px] font-display text-xs font-bold tracking-wider transition-colors relative flex items-center justify-center gap-1.5 ${
                  activeTab === tab.key
                    ? 'text-white'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                style={{ fontSize: '12px', lineHeight: '15px' }}
              >
                {tab.icon && <tab.icon className="h-3.5 w-3.5" />}
                {tab.label}
                {activeTab === tab.key && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#076BDD]" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* 2px solid white divider */}
        <div className="w-full mb-6" style={{ height: '2px', background: '#FFFFFF' }} />

        {activeTab === 'overview' ? (
          <>
            {/* Filter bar */}
            <div className="flex items-center gap-3 mb-8 max-w-[1160px] w-full mx-auto">
              <div className="relative w-[200px] shrink-0">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search tournaments..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 pl-8 bg-card border-border/50 text-sm"
                />
              </div>

              <Select value={gameFilter} onValueChange={setGameFilter}>
                <SelectTrigger className="filter-pill-trigger">
                  <SelectValue placeholder="All Games" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Games</SelectItem>
                  {SUPPORTED_GAMES.map(game => (
                    <SelectItem key={game} value={game}>{game}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="filter-pill-trigger">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="started">Live</SelectItem>
                  <SelectItem value="finalized">Completed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={platformFilter} onValueChange={setPlatformFilter}>
                <SelectTrigger className="filter-pill-trigger">
                  <SelectValue placeholder="All Platforms" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Platforms</SelectItem>
                  <SelectItem value="PlayStation">PlayStation</SelectItem>
                  <SelectItem value="PC">PC</SelectItem>
                  <SelectItem value="Xbox">Xbox</SelectItem>
                  <SelectItem value="Crossplatform">Crossplatform</SelectItem>
                </SelectContent>
              </Select>

              <Select value={feeFilter} onValueChange={setFeeFilter}>
                <SelectTrigger className="filter-pill-trigger">
                  <SelectValue placeholder="All Fees" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Fees</SelectItem>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>

              <div className="ml-auto text-xs text-muted-foreground whitespace-nowrap">
                {filteredTournaments.length} tournament{filteredTournaments.length !== 1 ? 's' : ''}
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-24">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredTournaments.length === 0 ? (
              <div className="text-center py-24">
                <Trophy className="h-16 w-16 mx-auto text-muted-foreground/40 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Tournaments Found</h2>
                <p className="text-muted-foreground mb-6">Try adjusting your filters</p>
                <Button variant="outline" onClick={() => { setStatusFilter('all'); setGameFilter('all'); setPlatformFilter('all'); setFeeFilter('all'); setSearchQuery(''); }}>
                  Clear Filters
                </Button>
              </div>
            ) : (
              <>
                {featured && (() => {
                  const checkInMinutes = (featured as any).check_in_minutes ?? 30;
                  const startTime = featured.start_date ? new Date(featured.start_date).getTime() : 0;
                  const checkInOpen = featured.status === 'open' && !!featured.start_date && Date.now() >= startTime - checkInMinutes * 60000 && Date.now() <= startTime;
                  return (
                    <HeroBanner
                      tournament={featured}
                      avatars={participantAvatars[featured.id] ?? []}
                      participantCount={featured.participant_count ?? 0}
                      isParticipant={myTournamentIds.has(featured.id)}
                      checkedIn={myCheckedIn[featured.id] ?? false}
                      checkInOpen={checkInOpen}
                    />
                  );
                })()}
                {rest.length > 0 && (
                  <div className="max-w-[1160px] w-full mx-auto">
                    <div className="flex items-center gap-3 mb-6">
                      <h2 className="font-display text-2xl tracking-wider">
                        {statusFilter === 'all' ? 'ALL TOURNAMENTS' : statusLabels[statusFilter]?.toUpperCase() ?? 'TOURNAMENTS'}
                      </h2>
                      <div className="flex-1 h-px bg-border/50" />
                    </div>
                    <div className="grid grid-cols-4 gap-5">
                      {rest.map((t, i) => renderCard(t, i))}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        ) : activeTab === 'my' ? (
          <>
            {isLoadingMy ? (
              <div className="flex items-center justify-center py-24">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : myTournaments.length === 0 ? (
              <div className="text-center py-24">
                <User className="h-16 w-16 mx-auto text-muted-foreground/40 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Tournaments Yet</h2>
                <p className="text-muted-foreground mb-6">Join a tournament to see it here!</p>
                <Button variant="outline" onClick={() => setActiveTab('overview')}>
                  Browse Tournaments
                </Button>
              </div>
            ) : (
              <>
                {myActive.length > 0 && (
                  <>
                    <div className="flex items-center gap-3 mb-6">
                      <h2 className="font-display text-xl tracking-wider">ACTIVE</h2>
                      <Badge className="bg-success/20 text-success border border-success/40 text-xs">{myActive.length}</Badge>
                      <div className="flex-1 h-px bg-border/50" />
                    </div>
                    <div className="flex flex-wrap gap-5 mb-10">
                      {myActive.map((t, i) => renderCard(t, i))}
                    </div>
                  </>
                )}

                {myPast.length > 0 && (
                  <>
                    <div className="flex items-center gap-3 mb-6">
                      <h2 className="font-display text-xl tracking-wider">PAST</h2>
                      <Badge className="bg-muted text-muted-foreground text-xs">{myPast.length}</Badge>
                      <div className="flex-1 h-px bg-border/50" />
                    </div>
                    <div className="flex flex-wrap gap-5">
                      {myPast.map((t, i) => renderCard(t, i))}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-6">
              <h2 className="font-display text-xl tracking-wider">ARCHIVED TOURNAMENTS</h2>
              <div className="flex-1 h-px bg-border/50" />
              <span className="text-xs text-muted-foreground">{archivedTournaments.length} archived</span>
            </div>

            {isLoadingArchived ? (
              <div className="flex items-center justify-center py-24">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : archivedTournaments.length === 0 ? (
              <div className="text-center py-24">
                <Archive className="h-16 w-16 mx-auto text-muted-foreground/40 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Archived Tournaments</h2>
                <p className="text-muted-foreground">Finalized tournaments can be archived from the admin dashboard.</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-5">
                {archivedTournaments.map((t, i) => renderCard(t, i))}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
