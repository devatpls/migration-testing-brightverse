import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useOnboardingRedirect } from '@/hooks/useOnboardingRedirect';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronRight, Trophy, Loader2 } from 'lucide-react';
import { FeaturedTournamentCard } from '@/components/home/FeaturedTournamentCard';
import { HallOfChampions } from '@/components/home/HallOfChampions';
import LandingPage from '@/pages/LandingPage';

export default function Index() {
  const { user, profile } = useAuth();
  useOnboardingRedirect();

  const [tournaments, setTournaments] = useState<any[]>([]);
  const [myTournamentIds, setMyTournamentIds] = useState<Set<string>>(new Set());
  const [myCheckedIn, setMyCheckedIn] = useState<Record<string, boolean>>({});
  const [participantCounts, setParticipantCounts] = useState<Record<string, number>>({});
  const [participantAvatars, setParticipantAvatars] = useState<Record<string, { avatar_url: string | null }[]>>({});
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    if (!user) return;
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    setLoading(true);

    const [tournamentsRes, myParticipationsRes] = await Promise.all([
      supabase.from('tournaments').select('*').in('status', ['open', 'started', 'finalized']).order('start_date', { ascending: true }).limit(20),
      supabase.from('participants').select('tournament_id, checked_in').eq('user_id', user!.id),
    ]);

    const allTournaments = tournamentsRes.data ?? [];
    setTournaments(allTournaments);
    const myParts = myParticipationsRes.data ?? [];
    setMyTournamentIds(new Set(myParts.map(p => p.tournament_id)));
    const checkedInMap: Record<string, boolean> = {};
    myParts.forEach(p => { checkedInMap[p.tournament_id] = p.checked_in ?? false; });
    setMyCheckedIn(checkedInMap);

    if (allTournaments.length > 0) {
      const ids = allTournaments.map(t => t.id);
      const { data: participants } = await supabase
        .from('participants')
        .select('tournament_id, user_id')
        .in('tournament_id', ids);

      const counts: Record<string, number> = {};
      const userIdsByTournament: Record<string, string[]> = {};
      (participants ?? []).forEach(p => {
        counts[p.tournament_id] = (counts[p.tournament_id] || 0) + 1;
        if (!userIdsByTournament[p.tournament_id]) userIdsByTournament[p.tournament_id] = [];
        if (userIdsByTournament[p.tournament_id].length < 5) userIdsByTournament[p.tournament_id].push(p.user_id);
      });
      setParticipantCounts(counts);

      // Fetch avatars for all unique participant user_ids (up to 5 per tournament)
      const allUserIds = [...new Set(Object.values(userIdsByTournament).flat())];
      if (allUserIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, avatar_url')
          .in('user_id', allUserIds);

        const profileMap: Record<string, string | null> = {};
        (profiles ?? []).forEach(p => { profileMap[p.user_id] = p.avatar_url; });

        const avatarsByTournament: Record<string, { avatar_url: string | null }[]> = {};
        for (const [tid, uids] of Object.entries(userIdsByTournament)) {
          avatarsByTournament[tid] = uids.map(uid => ({ avatar_url: profileMap[uid] ?? null }));
        }
        setParticipantAvatars(avatarsByTournament);
      }
    }

    setLoading(false);
  };




  const myActiveTournaments = useMemo(() => {
    return tournaments.filter(t => myTournamentIds.has(t.id) && ['open', 'started'].includes(t.status));
  }, [tournaments, myTournamentIds]);

  // Guest view
  if (!user) {
    return (
      <Layout>
        <LandingPage />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <h1 className="font-display text-2xl md:text-3xl tracking-wider text-foreground mb-4">HOME</h1>

        <Tabs defaultValue="overview" className="space-y-6">
          <div>
            <TabsList className="tabs-underline">
              <TabsTrigger value="overview" className="tab-underline-trigger">Overview</TabsTrigger>
              <TabsTrigger value="my-tournaments" className="tab-underline-trigger">My Active Tournaments</TabsTrigger>
            </TabsList>
            <div className="w-full mb-6" style={{ height: '2px', background: '#FFFFFF' }} />
          </div>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-10">
            {/* Featured Tournaments */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl tracking-wider text-foreground">FEATURED TOURNAMENTS</h2>
                <Link
                  to="/tournaments"
                  className="inline-flex items-center gap-2.5 h-[30px] px-2.5 py-[5px] rounded-[10px] font-body text-base font-bold text-foreground tracking-wider uppercase hover:opacity-90 transition-opacity"
                  style={{ background: 'rgba(16, 16, 16, 0.5)', boxShadow: '0px 4px 0px #076BDD' }}
                >
                  VIEW ALL TOURNAMENTS <ChevronRight className="h-5 w-5" />
                </Link>
              </div>


              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : tournaments.length > 0 ? (
                <div className="flex flex-wrap gap-5 justify-start">
                  {tournaments.slice(0, 4).map(t => {
                    const isParticipant = myTournamentIds.has(t.id);
                    const checkInMinutes = t.check_in_minutes ?? 30;
                    const startTime = t.start_date ? new Date(t.start_date).getTime() : 0;
                    const checkInOpen = t.status === 'open' && !!t.start_date && Date.now() >= startTime - checkInMinutes * 60000 && Date.now() <= startTime;
                    return (
                    <FeaturedTournamentCard
                      key={t.id}
                      tournament={t}
                      participantCount={participantCounts[t.id] ?? 0}
                      participantAvatars={participantAvatars[t.id] ?? []}
                      isParticipant={isParticipant}
                      checkedIn={myCheckedIn[t.id] ?? false}
                      checkInOpen={checkInOpen}
                    />
                  );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Trophy className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm font-body">No tournaments available yet.</p>
                  <Button variant="outline" size="sm" className="mt-4" asChild>
                    <Link to="/tournaments">Browse All Tournaments</Link>
                  </Button>
                </div>
              )}
            </section>

            {/* Divider */}
            <div className="w-full h-[1px] bg-border/50 my-2" />

            {/* Hall of Champions */}
            <HallOfChampions />
          </TabsContent>

          {/* My Active Tournaments Tab */}
          <TabsContent value="my-tournaments" className="space-y-4">
            <h2 className="font-display text-xl tracking-wider text-foreground">MY ACTIVE TOURNAMENTS</h2>
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : myActiveTournaments.length > 0 ? (
              <div className="flex flex-wrap gap-5 justify-start">
                {myActiveTournaments.map(t => {
                  const checkInMinutes = t.check_in_minutes ?? 30;
                  const startTime = t.start_date ? new Date(t.start_date).getTime() : 0;
                  const checkInOpen = t.status === 'open' && !!t.start_date && Date.now() >= startTime - checkInMinutes * 60000 && Date.now() <= startTime;
                  return (
                  <FeaturedTournamentCard
                    key={t.id}
                    tournament={t}
                    participantCount={participantCounts[t.id] ?? 0}
                    participantAvatars={participantAvatars[t.id] ?? []}
                    isParticipant
                    checkedIn={myCheckedIn[t.id] ?? false}
                    checkInOpen={checkInOpen}
                  />
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <Trophy className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm font-body">You haven't joined any active tournaments yet.</p>
                <Button variant="outline" size="sm" className="mt-4" asChild>
                  <Link to="/tournaments">Find Tournaments</Link>
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
