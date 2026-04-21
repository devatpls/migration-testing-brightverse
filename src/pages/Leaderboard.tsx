import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Trophy } from 'lucide-react';
import { XpIcon } from '@/components/XpIcon';
import { getTier } from '@/lib/tierConfig';

interface LeaderboardEntry {
  user_id: string;
  xp: number;
  balance: number;
  username: string;
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  tournaments: number;
  wins: number;
  matches: number;
  win_rate: number;
}

const podiumConfig = [
  {
    label: '1st',
    order: 'order-2',
    badgeBg: '#FED211',
    badgeBorder: 'none',
    badgeShadow: 'inset 0px -4px 0px rgba(0, 0, 0, 0.58)',
    ringGlow: '0px 0px 20px #FF7700, 0px 0px 10px #FEFE63',
    cardShadow: 'drop-shadow(0px 4px 10px rgba(255, 221, 0, 0.1)) drop-shadow(0px 4px 50px rgba(255, 221, 0, 0.38))',
    cardGlow: '0 0 20px rgba(255, 221, 0, 0.25), inset 0 0 15px rgba(255, 221, 0, 0.05)',
    cardBorderGradient: 'linear-gradient(180deg, #000000 0%, #EFC959 100%)',
    outerRingGradient: 'linear-gradient(180deg, #FFDD00 0%, #FFA167 49%, #FFDD00 100%)',
    outerRingWidth: 5,
    innerRingGradient: 'linear-gradient(180deg, #FF9500 0%, #FBE67B 15%, #FEFE63 45%, #F7814E 75%, #FFDD00 100%)',
    innerRingWidth: 2,
    cardHeight: 225,
    elevate: 32,
    bottomColor: '#EFC959',
  },
  {
    label: '2nd',
    order: 'order-1',
    badgeBg: 'linear-gradient(180deg, #454545 0%, #FFFFFF 50.48%, #454545 100%)',
    badgeBorder: '2px solid #B4B4B4',
    badgeShadow: 'inset 0px -4px 0px rgba(0, 0, 0, 0.2)',
    ringGlow: '0px 0px 20px #5C5C5C, 0px 0px 10px #DFDFDF',
    cardShadow: 'drop-shadow(0px 4px 10px rgba(136, 136, 136, 0.1)) drop-shadow(0px 4px 50px rgba(218, 218, 218, 0.38))',
    cardGlow: '0 0 20px rgba(180, 180, 180, 0.2), inset 0 0 15px rgba(180, 180, 180, 0.05)',
    cardBorderGradient: 'linear-gradient(180deg, #000000 0%, #B4B4B4 100%)',
    outerRingGradient: 'linear-gradient(180deg, #FFFFFF 0%, #888888 49%, #FFFFFF 100%)',
    outerRingWidth: 5,
    innerRingGradient: 'linear-gradient(180deg, #B4B4B4 0%, #E0E0E0 15%, #FFFFFF 45%, #C0C0C0 75%, #B4B4B4 100%)',
    innerRingWidth: 2,
    cardHeight: 225,
    elevate: 0,
    bottomColor: '#B4B4B4',
  },
  {
    label: '3rd',
    order: 'order-3',
    badgeBg: 'linear-gradient(159.19deg, #764A41 11.43%, #BC8469 51.79%, #FFFFFF 87.3%, #764A41 132.5%, #BC8469 179.32%)',
    badgeBorder: '2px solid #9C6956',
    badgeShadow: 'inset 0px -4px 0px rgba(0, 0, 0, 0.26)',
    ringGlow: '0px 0px 20px #93483B, 0px 0px 10px #9D5235',
    cardShadow: 'drop-shadow(0px 4px 10px rgba(225, 129, 77, 0.1)) drop-shadow(0px 4px 50px #E1814D)',
    cardGlow: '0 0 20px rgba(225, 129, 77, 0.25), inset 0 0 15px rgba(225, 129, 77, 0.05)',
    cardBorderGradient: 'linear-gradient(180deg, #000000 0%, #9C6956 100%)',
    outerRingGradient: 'linear-gradient(180deg, #BC8469 0%, #764A41 49%, #BC8469 100%)',
    outerRingWidth: 5,
    innerRingGradient: 'linear-gradient(180deg, #9C6956 0%, #BC8469 15%, #D4A088 45%, #9C6956 75%, #764A41 100%)',
    innerRingWidth: 2,
    cardHeight: 225,
    elevate: 0,
    bottomColor: '#9C6956',
  },
];

function PodiumCard({ entry, config }: { entry: LeaderboardEntry; config: typeof podiumConfig[0] }) {
  return (
    <div
      className={`${config.order} relative flex flex-col items-center`}
      style={{
        width: 174,
        height: 225,
        marginBottom: config.elevate,
        filter: config.cardShadow,
        boxShadow: config.cardGlow,
        borderRadius: 10,
        background: 'transparent',
      }}
    >
      {/* Gradient border overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 10,
          padding: '1px',
          background: config.cardBorderGradient,
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          pointerEvents: 'none',
        }}
      />
      {/* Bottom color accent line */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 10,
          right: 10,
          height: 2,
          background: config.bottomColor,
          borderRadius: '0 0 8px 8px',
          pointerEvents: 'none',
        }}
      />
      {/* Avatar area */}
      <div className="relative" style={{ width: 154, height: 167, marginTop: 10 }}>
        {/* Outer ring glow layer */}
        <div
          className="absolute rounded-full"
          style={{
            width: 154,
            height: 154,
            left: 0,
            top: 13,
            boxShadow: config.ringGlow,
          }}
        />
        {/* Outer ring (Ellipse 5) - gradient stroke */}
        <div
          className="absolute rounded-full"
          style={{
            width: 154,
            height: 154,
            left: 0,
            top: 13,
            background: config.outerRingGradient,
            WebkitMask: `radial-gradient(circle, transparent ${77 - config.outerRingWidth}px, black ${77 - config.outerRingWidth + 0.5}px)`,
            mask: `radial-gradient(circle, transparent ${77 - config.outerRingWidth}px, black ${77 - config.outerRingWidth + 0.5}px)`,
          }}
        />
        {/* Inner ring (Ellipse 6) - 134px, stroke-width per config */}
        <div
          className="absolute rounded-full"
          style={{
            width: 134,
            height: 134,
            left: 10,
            top: 23,
            background: config.innerRingGradient,
            WebkitMask: `radial-gradient(circle, transparent ${67 - config.innerRingWidth}px, black ${67 - config.innerRingWidth + 0.5}px)`,
            mask: `radial-gradient(circle, transparent ${67 - config.innerRingWidth}px, black ${67 - config.innerRingWidth + 0.5}px)`,
          }}
        />
        {/* Avatar */}
        <Avatar
          className="absolute"
          style={{ width: 124, height: 124, left: 15, top: 28 }}
        >
          <AvatarImage src={entry.avatar_url ?? undefined} className="object-cover" />
          <AvatarFallback className="bg-muted text-muted-foreground font-display text-lg">
            {entry.username.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        {/* Position badge */}
        <div
          className="absolute flex items-center justify-center rounded-full"
          style={{
            width: 35,
            height: 35,
            left: 60,
            top: 0,
            background: config.badgeBg,
            border: config.badgeBorder,
            boxShadow: config.badgeShadow,
          }}
        >
          <span className="text-black font-display text-[10px] font-bold tracking-wider">
            {config.label}
          </span>
        </div>
      </div>

      {/* Info overlay */}
      <div
        className="absolute flex flex-col items-center justify-center"
        style={{
          width: 170,
          left: 2,
          top: 112,
          bottom: 0,
          background: 'linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, #000000 30.29%)',
          borderRadius: '0 0 10px 10px',
          padding: '0px',
          gap: 2,
        }}
      >
        <p className="font-display font-bold text-foreground text-center w-full truncate" style={{ fontSize: 24, lineHeight: '30px' }}>
          {entry.username}
        </p>
        <p className="font-body font-normal text-foreground text-center w-full truncate" style={{ fontSize: 11, lineHeight: '14px' }}>
          {entry.display_name || entry.username}
        </p>
        <div className="flex items-center justify-center gap-[5px] w-full" style={{ fontSize: 12, lineHeight: '15px' }}>
          <span className="font-body font-bold text-foreground flex items-center gap-0.5">
            <XpIcon size={10} />{entry.xp}
          </span>
          <span className="font-body font-bold text-foreground flex items-center gap-0.5">
            <XpIcon size={10} />{entry.xp}
          </span>
          <span className="font-body font-bold text-foreground">
            {entry.win_rate}% WL
          </span>
        </div>
        <p className="font-body font-normal text-foreground text-center w-full" style={{ fontSize: 12, lineHeight: '15px' }}>
          {entry.matches} Matches
        </p>
      </div>
    </div>
  );
}

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    setIsLoading(true);

    const { data: wallets, error: rpcError } = await supabase
      .rpc('get_leaderboard', { limit_count: 50 });
    if (rpcError) console.error('Leaderboard RPC error:', rpcError);

    if (!wallets || wallets.length === 0) {
      setEntries([]);
      setIsLoading(false);
      return;
    }

    const userIds = wallets.map(w => w.user_id);

    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, username, display_name, first_name, last_name, avatar_url')
      .in('user_id', userIds);

    let participantsQuery = supabase
      .from('participants')
      .select('user_id, tournament_id')
      .in('user_id', userIds);
    const { data: participants } = await participantsQuery;

    let winsQuery = supabase.from('matches').select('winner_id, tournament_id').in('winner_id', userIds).eq('status', 'completed');
    let p1Query = supabase.from('matches').select('player1_id, tournament_id').in('player1_id', userIds).eq('status', 'completed');
    let p2Query = supabase.from('matches').select('player2_id, tournament_id').in('player2_id', userIds).eq('status', 'completed');
    const [{ data: matchWins }, { data: matchesP1 }, { data: matchesP2 }] = await Promise.all([
      winsQuery, p1Query, p2Query,
    ]);

    const profileMap = new Map((profiles ?? []).map(p => [p.user_id, p]));
    const tournamentCount = new Map<string, Set<string>>();
    for (const p of (participants ?? [])) {
      if (!tournamentCount.has(p.user_id)) tournamentCount.set(p.user_id, new Set());
      tournamentCount.get(p.user_id)!.add(p.tournament_id);
    }
    const winCount = new Map<string, number>();
    for (const m of (matchWins ?? [])) {
      if (m.winner_id) winCount.set(m.winner_id, (winCount.get(m.winner_id) ?? 0) + 1);
    }
    const matchCount = new Map<string, number>();
    for (const m of (matchesP1 ?? [])) {
      if (m.player1_id) matchCount.set(m.player1_id, (matchCount.get(m.player1_id) ?? 0) + 1);
    }
    for (const m of (matchesP2 ?? [])) {
      if (m.player2_id) matchCount.set(m.player2_id, (matchCount.get(m.player2_id) ?? 0) + 1);
    }

    const result: LeaderboardEntry[] = wallets.map(w => {
      const p = profileMap.get(w.user_id);
      const wins = winCount.get(w.user_id) ?? 0;
      const matches = matchCount.get(w.user_id) ?? 0;
      return {
        user_id: w.user_id,
        xp: w.xp,
        balance: 0,
        username: p?.username ?? 'Unknown',
        display_name: p?.display_name ?? null,
        first_name: (p as any)?.first_name ?? null,
        last_name: (p as any)?.last_name ?? null,
        avatar_url: p?.avatar_url ?? null,
        tournaments: tournamentCount.get(w.user_id)?.size ?? 0,
        wins,
        matches,
        win_rate: matches > 0 ? Math.round((wins / matches) * 100) : 0,
      };
    });

    setEntries(result);
    setIsLoading(false);
  };

  const topThree = entries.slice(0, 3);
  const rest = entries.slice(3);

  // Reorder for display: 2nd, 1st, 3rd
  const podiumOrder = topThree.length === 3
    ? [{ entry: topThree[1], config: podiumConfig[1] }, { entry: topThree[0], config: podiumConfig[0] }, { entry: topThree[2], config: podiumConfig[2] }]
    : topThree.map((e, i) => ({ entry: e, config: podiumConfig[i] }));

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-5xl animate-fade-in">
        {/* Header */}
        <h1 className="font-display text-2xl md:text-3xl tracking-wider text-foreground mb-4">LEADERBOARD</h1>
        <div className="w-full mb-6" style={{ height: '2px', background: '#FFFFFF' }} />
        <div className="flex items-center justify-end mb-8">
          <p className="text-xs text-muted-foreground font-body">{entries.length} players ranked</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Trophy className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <p className="text-muted-foreground font-body">No players ranked yet. Be the first!</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-8">
            {/* Podium */}
            <div className="flex items-end justify-center gap-2 pt-4">
              {podiumOrder.map(({ entry, config }) => (
                <PodiumCard key={entry.user_id} entry={entry} config={config} />
              ))}
            </div>

            {/* Table for rest */}
            {rest.length > 0 && (
              <div className="flex flex-col w-full">
                {/* Header labels */}
                <div
                  className="grid items-center px-2.5 py-1 font-body text-xs font-bold text-foreground mb-1"
                  style={{ gridTemplateColumns: '220px 1fr 1fr 1fr 1fr 1fr' }}
                >
                  <span>Player</span>
                  <span className="text-center">Tournaments</span>
                  <span className="text-center">Matches</span>
                  <span className="text-center">Wins</span>
                  <span className="text-center">Win Rate</span>
                  <span className="text-center">XP</span>
                </div>
                {/* Rows */}
                {rest.map((entry, i) => {
                  const isFirst = i === 0;
                  const isLast = i === rest.length - 1;
                  const borderRadius = isFirst
                    ? '10px 10px 0px 0px'
                    : isLast
                    ? '0px 0px 10px 10px'
                    : '0px';
                  const tier = getTier(entry.xp);
                  return (
                    <div
                      key={entry.user_id}
                      className="grid items-center px-2.5 py-[5px] h-[42px] backdrop-blur-sm animate-stagger-in"
                      style={{
                        gridTemplateColumns: '220px 1fr 1fr 1fr 1fr 1fr',
                        border: '1px solid rgba(255, 255, 255, 0.8)',
                        borderRadius,
                        marginTop: i > 0 ? '-1px' : undefined,
                        animationDelay: `${Math.min(i * 70, 600)}ms`,
                      }}
                    >
                      {/* Rank + Player */}
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-body text-xs font-bold text-foreground shrink-0 w-[28px]">{i + 4}th</span>
                        <Avatar className="h-[30px] w-[30px] shrink-0">
                          <AvatarImage src={entry.avatar_url ?? undefined} />
                          <AvatarFallback className="bg-muted text-muted-foreground text-[10px]">
                            {entry.username.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-body text-xs font-bold text-foreground truncate">{entry.username}</span>
                        <img src={tier.badge} alt={tier.label} className="h-4 w-4 shrink-0" />
                      </div>
                      <span className="font-body text-xs font-bold text-foreground text-center">{entry.tournaments}</span>
                      <span className="font-body text-xs font-bold text-foreground text-center">{entry.matches}</span>
                      <span className="font-body text-xs font-bold text-foreground text-center">{entry.wins}</span>
                      <span className="font-body text-xs font-bold text-foreground text-center">{entry.win_rate}%</span>
                      <span className="font-body text-xs font-bold text-foreground text-center">{entry.xp}XP</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
