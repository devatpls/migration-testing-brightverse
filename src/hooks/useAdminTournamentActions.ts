import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { generateSingleEliminationBracket } from '@/lib/bracketEngine';

export interface AdminTournament {
  id: string;
  name: string;
  status: string;
  start_date: string | null;
  match_duration_minutes: number;
  entry_fee_points: number;
  entry_fee_aed: number;
  points_per_match_win: number;
  points_per_tournament_win: number;
}

interface UseAdminTournamentActionsOptions {
  userId: string | undefined;
  onSuccess?: () => void;
}

export interface ConfirmAction {
  type: 'cancel' | 'delete' | 'finalize' | 'disqualify' | 'double_disqualify' | 'archive';
  tournament: AdminTournament;
  title: string;
  description: string;
  onNavigateAfter?: () => void;
  extra?: {
    playerId?: string;
    playerName?: string;
    matchId?: string;
    player1Id?: string | null;
    player2Id?: string | null;
  };
}

interface AdminMatchActionInput {
  match: {
    id: string;
    match_number: number | null;
    player1_id: string | null;
    player2_id: string | null;
    winner_id: string | null;
    player1_score: number | null;
    player2_score: number | null;
    status: string;
  };
  winnerId: string;
  player1Score: number;
  player2Score: number;
}

export function useAdminTournamentActions({ userId, onSuccess }: UseAdminTournamentActionsOptions) {
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  const advanceWinner = async (
    tournamentId: string,
    currentMatchNumber: number,
    winnerId: string,
    allMatches: { round: number; match_number: number }[]
  ) => {
    const firstRoundMatches = allMatches.filter(m => m.round === 1);
    const totalFirstRound = firstRoundMatches.length;
    const nextMatchNum = totalFirstRound + Math.ceil(currentMatchNumber / 2);
    const slot = currentMatchNumber % 2 === 1 ? 'player1_id' : 'player2_id';
    const nextMatch = allMatches.find(m => m.match_number === nextMatchNum);
    if (!nextMatch) return;
    await supabase
      .from('matches')
      .update({ [slot]: winnerId })
      .eq('tournament_id', tournamentId)
      .eq('match_number', nextMatchNum);
  };

  const getNextMatchMeta = (currentMatchNumber: number, allMatches: { round: number; match_number: number | null }[]) => {
    const firstRoundMatches = allMatches.filter(m => m.round === 1);
    const totalFirstRound = firstRoundMatches.length;
    const nextMatchNum = totalFirstRound + Math.ceil(currentMatchNumber / 2);
    const slot = currentMatchNumber % 2 === 1 ? 'player1_id' : 'player2_id';
    return { nextMatchNum, slot };
  };

  const propagateEmptySlot = async (
    tournamentId: string,
    currentMatchNumber: number,
    allMatches: { round: number; match_number: number | null }[]
  ) => {
    const { nextMatchNum, slot } = getNextMatchMeta(currentMatchNumber, allMatches);
    const nextMatch = allMatches.find(m => m.match_number === nextMatchNum);
    if (!nextMatch) return;

    await supabase
      .from('matches')
      .update({ [slot]: null } as any)
      .eq('tournament_id', tournamentId)
      .eq('match_number', nextMatchNum);

    const { data: refreshedNextMatch } = await supabase
      .from('matches')
      .select('*')
      .eq('tournament_id', tournamentId)
      .eq('match_number', nextMatchNum)
      .single();

    if (!refreshedNextMatch) return;

    const p1 = refreshedNextMatch.player1_id;
    const p2 = refreshedNextMatch.player2_id;

    if ((p1 && !p2) || (!p1 && p2)) {
      const walkoverWinner = p1 || p2;
      await supabase
        .from('matches')
        .update({
          winner_id: walkoverWinner,
          status: 'completed',
          reviewed_by: userId,
          reviewed_at: new Date().toISOString(),
        } as any)
        .eq('id', refreshedNextMatch.id);

      await supabase.from('match_history').insert({
        match_id: refreshedNextMatch.id,
        action: 'AUTO_ADVANCED_WALKOVER',
        performed_by: userId!,
        winner_id: walkoverWinner,
      });

      await advanceWinner(tournamentId, nextMatchNum, walkoverWinner!, allMatches as { round: number; match_number: number }[]);
      return;
    }

    if (!p1 && !p2) {
      await supabase
        .from('matches')
        .update({
          winner_id: null,
          status: 'completed',
          reviewed_by: userId,
          reviewed_at: new Date().toISOString(),
        } as any)
        .eq('id', refreshedNextMatch.id);

      if (refreshedNextMatch.match_number) {
        await propagateEmptySlot(tournamentId, refreshedNextMatch.match_number, allMatches);
      }
    }
  };

  const handleResolveMatchWinner = async ({ tournament, match, winnerId, player1Score, player2Score }: { tournament: AdminTournament } & AdminMatchActionInput) => {
    if (!userId) return;
    if (![match.player1_id, match.player2_id].includes(winnerId)) {
      toast.error('Winner must be one of the match players');
      return;
    }

    setActionLoading(tournament.id);
    try {
      await supabase
        .from('matches')
        .update({
          winner_id: winnerId,
          player1_score: player1Score,
          player2_score: player2Score,
          status: 'completed',
          reviewed_by: userId,
          reviewed_at: new Date().toISOString(),
          rejection_reason: null,
        } as any)
        .eq('id', match.id);

      const { data: allMatches } = await supabase
        .from('matches')
        .select('round, match_number')
        .eq('tournament_id', tournament.id);

      if (match.match_number && allMatches) {
        await advanceWinner(tournament.id, match.match_number, winnerId, allMatches as { round: number; match_number: number }[]);
      }

      // Match win BP — use tournament's configured points_per_match_win
      const matchWinBp = tournament.points_per_match_win ?? 5;
      if (matchWinBp > 0) {
        const { error: bpErr } = await supabase.rpc('award_points', {
          _user_id: winnerId,
          _amount: matchWinBp,
          _type: 'match_win',
          _reference_id: match.id,
          _description: `Match win bonus in ${tournament.name}`,
        });
        if (bpErr) console.error('Failed to award match win BP:', bpErr);
      }

      // Award 10 XP for match win
      const { error: xpErr } = await supabase.rpc('award_xp' as any, {
        _user_id: winnerId,
        _amount: 10,
        _type: 'match_win_xp',
        _reference_id: match.id,
        _description: `Match win XP in ${tournament.name}`,
      });
      if (xpErr) console.error('Failed to award match win XP:', xpErr);

      await supabase.from('match_history').insert({
        match_id: match.id,
        action: 'ADMIN_RESULT_SET',
        performed_by: userId,
        winner_id: winnerId,
        score: `${player1Score}-${player2Score}`,
      });

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'MATCH_RESOLVED_BY_ADMIN',
        performed_by: userId,
        metadata: { match_id: match.id, winner_id: winnerId, player1_score: player1Score, player2_score: player2Score },
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'MATCH',
        entity_id: match.id,
        action: 'ADMIN_RESULT_SET',
        metadata: { tournament_id: tournament.id, winner_id: winnerId, player1_score: player1Score, player2_score: player2Score },
      });

      // Notify the winner
      await supabase.rpc('notify_user' as any, {
        _user_id: winnerId,
        _type: 'match_win',
        _title: 'You won your match!',
        _message: `Congratulations! You won Match #${match.match_number ?? ''} in "${tournament.name}".`,
        _link: `/tournaments/${tournament.id}`,
      });

      toast.success('Winner updated successfully');
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to update winner');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDoubleDisqualify = useCallback((
    tournament: AdminTournament,
    match: {
      id: string;
      match_number: number | null;
      player1_id: string | null;
      player2_id: string | null;
    },
    player1Name: string,
    player2Name: string,
  ) => {
    setConfirmAction({
      type: 'double_disqualify',
      tournament,
      title: 'Double disqualify match',
      description: `Are you sure you want to double disqualify ${player1Name} and ${player2Name} in "${tournament.name}"? This will complete the match with no winner and propagate an empty slot forward.`,
      extra: {
        matchId: match.id,
        player1Id: match.player1_id,
        player2Id: match.player2_id,
      },
    });
  }, []);

  const executeDoubleDisqualify = async (
    tournament: AdminTournament,
    matchId: string,
    player1Id?: string | null,
    player2Id?: string | null,
  ) => {
    if (!userId) return;
    setActionLoading(tournament.id);
    try {
      if (player1Id) {
        await supabase.from('participants').update({ disqualified: true } as any).eq('tournament_id', tournament.id).eq('user_id', player1Id);
      }
      if (player2Id) {
        await supabase.from('participants').update({ disqualified: true } as any).eq('tournament_id', tournament.id).eq('user_id', player2Id);
      }

      const { data: match } = await supabase
        .from('matches')
        .select('*')
        .eq('id', matchId)
        .single();

      if (!match) throw new Error('Match not found');

      await supabase
        .from('matches')
        .update({
          winner_id: null,
          player1_score: null,
          player2_score: null,
          status: 'completed',
          reviewed_by: userId,
          reviewed_at: new Date().toISOString(),
          rejection_reason: null,
        } as any)
        .eq('id', matchId);

      const { data: allMatches } = await supabase
        .from('matches')
        .select('round, match_number')
        .eq('tournament_id', tournament.id);

      if (match.match_number && allMatches) {
        await propagateEmptySlot(tournament.id, match.match_number, allMatches as { round: number; match_number: number | null }[]);
      }

      await supabase.from('match_history').insert({
        match_id: matchId,
        action: 'ADMIN_DOUBLE_DISQUALIFIED',
        performed_by: userId,
        winner_id: null,
      });

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'MATCH_DOUBLE_DISQUALIFIED',
        performed_by: userId,
        metadata: { match_id: matchId, player1_id: player1Id ?? null, player2_id: player2Id ?? null },
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'MATCH',
        entity_id: matchId,
        action: 'ADMIN_DOUBLE_DISQUALIFIED',
        metadata: { tournament_id: tournament.id, player1_id: player1Id ?? null, player2_id: player2Id ?? null },
      });

      toast.success('Match marked as double disqualified');
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to double disqualify match');
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenRegistration = async (tournament: AdminTournament) => {
    if (!userId) return;
    setActionLoading(tournament.id);
    try {
      const { error } = await supabase
        .from('tournaments')
        .update({ status: 'open' })
        .eq('id', tournament.id);
      if (error) throw error;
      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'OPENED_REGISTRATION',
        performed_by: userId,
      });
      // Notify all users about the new open tournament
      await supabase.rpc('notify_all_users' as any, {
        _type: 'new_tournament',
        _title: 'New Tournament Open!',
        _message: `Registration is now open for "${tournament.name}". Join now!`,
        _link: `/tournaments/${tournament.id}`,
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'TOURNAMENT',
        entity_id: tournament.id,
        action: 'OPENED_REGISTRATION',
      });

      toast.success('Registration is now open!');
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to open registration');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStartTournament = async (tournament: AdminTournament) => {
    if (!userId) return;
    setActionLoading(tournament.id);
    try {
      const { data: participants, error: partError } = await supabase
        .from('participants')
        .select('user_id')
        .eq('tournament_id', tournament.id)
        .order('seed', { ascending: true });

      if (partError) throw partError;
      if (!participants || participants.length < 2) {
        toast.error('Need at least 2 participants to start');
        setActionLoading(null);
        return;
      }

      const participantIds = participants.map(p => p.user_id);
      const bracketMatches = generateSingleEliminationBracket(participantIds);

      const startDate = tournament.start_date ? new Date(tournament.start_date) : new Date();
      const matchDuration = tournament.match_duration_minutes || 30;

      const matchInserts = bracketMatches.map(m => {
        const roundOffset = (m.round - 1) * matchDuration;
        const scheduledAt = new Date(startDate.getTime() + roundOffset * 60 * 1000);
        return {
          tournament_id: tournament.id,
          round: m.round,
          match_number: m.match_number,
          player1_id: m.player1_id,
          player2_id: m.player2_id,
          status: 'pending' as const,
          scheduled_at: scheduledAt.toISOString(),
        };
      });

      const { error: matchError } = await supabase.from('matches').insert(matchInserts);
      if (matchError) throw matchError;

      const byeMatches = bracketMatches.filter(
        m => m.round === 1 && ((m.player1_id && !m.player2_id) || (!m.player1_id && m.player2_id))
      );
      for (const bye of byeMatches) {
        const winnerId = bye.player1_id || bye.player2_id;
        await supabase
          .from('matches')
          .update({ winner_id: winnerId, status: 'completed' })
          .eq('tournament_id', tournament.id)
          .eq('match_number', bye.match_number);
        await advanceWinner(tournament.id, bye.match_number, winnerId!, bracketMatches);
      }

      const { error } = await supabase
        .from('tournaments')
        .update({ status: 'started' })
        .eq('id', tournament.id);
      if (error) throw error;

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'STARTED',
        performed_by: userId,
        metadata: { participants_count: participantIds.length, matches_generated: bracketMatches.length },
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'TOURNAMENT',
        entity_id: tournament.id,
        action: 'STARTED',
        metadata: { participants_count: participantIds.length, matches_generated: bracketMatches.length },
      });

      // Notify all participants that the tournament has started
      for (const p of participants) {
        await supabase.rpc('notify_user' as any, {
          _user_id: p.user_id,
          _type: 'tournament_starting',
          _title: 'Tournament Started!',
          _message: `"${tournament.name}" has started! Check your bracket and get ready for your matches.`,
          _link: `/tournaments/${tournament.id}`,
        });
      }

      // Notify both players of each scheduled match
      // Fetch created matches with player info for notification messages
      const { data: createdMatches } = await supabase
        .from('matches')
        .select('match_number, player1_id, player2_id, scheduled_at')
        .eq('tournament_id', tournament.id)
        .eq('round', 1)
        .not('player1_id', 'is', null)
        .not('player2_id', 'is', null);

      if (createdMatches) {
        // Collect unique player IDs to fetch profiles
        const playerIds = new Set<string>();
        for (const m of createdMatches) {
          if (m.player1_id) playerIds.add(m.player1_id);
          if (m.player2_id) playerIds.add(m.player2_id);
        }
        const { data: playerProfiles } = await supabase
          .from('profiles')
          .select('user_id, display_name, username')
          .in('user_id', Array.from(playerIds));
        const profileMap = new Map((playerProfiles ?? []).map(p => [p.user_id, p.display_name || p.username]));

        for (const m of createdMatches) {
          const scheduledTime = m.scheduled_at ? new Date(m.scheduled_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : 'TBD';
          if (m.player1_id) {
            const opponentName = profileMap.get(m.player2_id!) ?? 'your opponent';
            await supabase.rpc('notify_user' as any, {
              _user_id: m.player1_id,
              _type: 'match_scheduled',
              _title: 'Your Match is Scheduled!',
              _message: `You're matched against ${opponentName} in "${tournament.name}" (Match #${m.match_number}). Scheduled: ${scheduledTime}.`,
              _link: `/tournaments/${tournament.id}`,
            });
          }
          if (m.player2_id) {
            const opponentName = profileMap.get(m.player1_id!) ?? 'your opponent';
            await supabase.rpc('notify_user' as any, {
              _user_id: m.player2_id,
              _type: 'match_scheduled',
              _title: 'Your Match is Scheduled!',
              _message: `You're matched against ${opponentName} in "${tournament.name}" (Match #${m.match_number}). Scheduled: ${scheduledTime}.`,
              _link: `/tournaments/${tournament.id}`,
            });
          }
        }
      }

      toast.success('Tournament started! Bracket generated.');
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to start tournament');
    } finally {
      setActionLoading(null);
    }
  };

  const executeFinalize = async (tournament: AdminTournament) => {
    if (!userId) return;
    setActionLoading(tournament.id);
    try {
      // Get all completed matches to determine placements
      const { data: allMatches } = await supabase
        .from('matches')
        .select('id, round, match_number, player1_id, player2_id, winner_id, status')
        .eq('tournament_id', tournament.id)
        .eq('status', 'completed')
        .order('match_number', { ascending: false });

      if (!allMatches || allMatches.length === 0) {
        toast.error('Cannot finalize: no completed matches.');
        setActionLoading(null);
        return;
      }

      const finalMatch = allMatches[0];
      if (!finalMatch?.winner_id) {
        toast.error('Cannot finalize: final match has no winner yet.');
        setActionLoading(null);
        return;
      }

      // Fetch prize pool from tournament
      const { data: tournamentPrizes } = await supabase
        .from('tournaments')
        .select('prize_1st_points, prize_1st_aed, prize_2nd_points, prize_2nd_aed, prize_3rd_points, prize_3rd_aed')
        .eq('id', tournament.id)
        .single();

      const { error } = await supabase
        .from('tournaments')
        .update({ status: 'finalized' })
        .eq('id', tournament.id);
      if (error) throw error;

      // Helper to award BP prize
      const awardPrizeBp = async (userId: string, amount: number, type: string, description: string) => {
        if (amount <= 0) return;
        const { error: e } = await supabase.rpc('award_points', {
          _user_id: userId,
          _amount: amount,
          _type: type,
          _reference_id: tournament.id,
          _description: description,
        });
        if (e) console.error(`Failed to award ${type}:`, e);
      };

      // 1st place BP + AED prizes
      if (tournamentPrizes) {
        await awardPrizeBp(finalMatch.winner_id, tournamentPrizes.prize_1st_points ?? 0, 'tournament_prize_bp_1st', `1st place BP prize in ${tournament.name}`);
        await awardPrizeBp(finalMatch.winner_id, tournamentPrizes.prize_1st_aed ?? 0, 'tournament_prize_aed_1st', `1st place AED prize in ${tournament.name}`);
      }

      // --- Placement XP ---
      // 1st place: 200 XP (final match winner)
      await supabase.rpc('award_xp' as any, {
        _user_id: finalMatch.winner_id,
        _amount: 200,
        _type: 'tournament_placement',
        _reference_id: tournament.id,
        _description: `1st place in ${tournament.name}`,
      });

      // 2nd place: 100 XP (final match loser)
      const secondPlaceId = finalMatch.player1_id === finalMatch.winner_id
        ? finalMatch.player2_id
        : finalMatch.player1_id;
      if (secondPlaceId) {
        await supabase.rpc('award_xp' as any, {
          _user_id: secondPlaceId,
          _amount: 100,
          _type: 'tournament_placement',
          _reference_id: tournament.id,
          _description: `2nd place in ${tournament.name}`,
        });
        // 2nd place BP + AED prizes
        if (tournamentPrizes) {
          await awardPrizeBp(secondPlaceId, tournamentPrizes.prize_2nd_points ?? 0, 'tournament_prize_bp_2nd', `2nd place BP prize in ${tournament.name}`);
          await awardPrizeBp(secondPlaceId, tournamentPrizes.prize_2nd_aed ?? 0, 'tournament_prize_aed_2nd', `2nd place AED prize in ${tournament.name}`);
        }
      }

      // 3rd/4th place: 50 XP each (semi-final losers)
      if (finalMatch.match_number) {
        const semi1Num = (finalMatch.match_number - 1) * 2 - 1;
        const semi2Num = (finalMatch.match_number - 1) * 2;
        // Find semi-final matches by looking for matches that feed into the final
        const { data: firstRoundMatches } = await supabase
          .from('matches')
          .select('match_number')
          .eq('tournament_id', tournament.id)
          .eq('round', 1);
        
        const totalFirstRound = firstRoundMatches?.length ?? 0;
        // Semi-final match numbers feed into final: the two matches whose ceil(matchNum/2) + totalFirstRound = finalMatchNumber
        const semiMatches = allMatches.filter(m => {
          if (!m.match_number || !m.winner_id) return false;
          const nextMatchNum = totalFirstRound + Math.ceil(m.match_number / 2);
          return nextMatchNum === finalMatch.match_number && m.id !== finalMatch.id;
        });

        for (const semi of semiMatches) {
          const loserId = semi.player1_id === semi.winner_id ? semi.player2_id : semi.player1_id;
          if (loserId) {
            await supabase.rpc('award_xp' as any, {
              _user_id: loserId,
              _amount: 50,
              _type: 'tournament_placement',
              _reference_id: tournament.id,
              _description: `3rd/4th place in ${tournament.name}`,
            });
            // 3rd/4th place BP + AED prizes (split evenly per semi-finalist)
            if (tournamentPrizes) {
              const bpPerPlayer = Math.floor((tournamentPrizes.prize_3rd_points ?? 0) / 2);
              const aedPerPlayer = Math.floor((tournamentPrizes.prize_3rd_aed ?? 0) / 2);
              await awardPrizeBp(loserId, bpPerPlayer, 'tournament_prize_bp_3rd', `3rd/4th place BP prize in ${tournament.name}`);
              await awardPrizeBp(loserId, aedPerPlayer, 'tournament_prize_aed_3rd', `3rd/4th place AED prize in ${tournament.name}`);
            }
          }
        }
      }

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'FINALIZED',
        performed_by: userId,
        metadata: { winner_id: finalMatch.winner_id },
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'TOURNAMENT',
        entity_id: tournament.id,
        action: 'FINALIZED',
        metadata: { winner_id: finalMatch.winner_id },
      });

      // Notify placement holders
      await supabase.rpc('notify_user' as any, {
        _user_id: finalMatch.winner_id,
        _type: 'tournament_finished',
        _title: '🥇 1st Place!',
        _message: `Congratulations! You finished 1st in "${tournament.name}"!`,
        _link: `/tournaments/${tournament.id}`,
      });

      if (secondPlaceId) {
        await supabase.rpc('notify_user' as any, {
          _user_id: secondPlaceId,
          _type: 'tournament_finished',
          _title: '🥈 2nd Place!',
          _message: `Great run! You finished 2nd in "${tournament.name}".`,
          _link: `/tournaments/${tournament.id}`,
        });
      }

      // Notify 3rd/4th place
      if (finalMatch.match_number) {
        const { data: firstRoundMatchesForNotif } = await supabase
          .from('matches')
          .select('match_number')
          .eq('tournament_id', tournament.id)
          .eq('round', 1);
        const totalFirstRoundNotif = firstRoundMatchesForNotif?.length ?? 0;
        const semiMatchesNotif = allMatches.filter(m => {
          if (!m.match_number || !m.winner_id) return false;
          const nextMatchNum = totalFirstRoundNotif + Math.ceil(m.match_number / 2);
          return nextMatchNum === finalMatch.match_number && m.id !== finalMatch.id;
        });
        for (const semi of semiMatchesNotif) {
          const loserId = semi.player1_id === semi.winner_id ? semi.player2_id : semi.player1_id;
          if (loserId) {
            await supabase.rpc('notify_user' as any, {
              _user_id: loserId,
              _type: 'tournament_finished',
              _title: '🥉 3rd/4th Place',
              _message: `Well played! You finished 3rd/4th in "${tournament.name}".`,
              _link: `/tournaments/${tournament.id}`,
            });
          }
        }
      }

      toast.success(`Tournament finalized! Placement XP awarded.`);
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to finalize tournament');
    } finally {
      setActionLoading(null);
    }
  };

  const executeCancel = async (tournament: AdminTournament) => {
    if (!userId) return;
    setActionLoading(tournament.id);
    try {
      const { data: participants } = await supabase
        .from('participants')
        .select('user_id')
        .eq('tournament_id', tournament.id);

      if (participants && participants.length > 0 && (tournament.entry_fee_points > 0 || tournament.entry_fee_aed > 0)) {
        for (const p of participants) {
          if (tournament.entry_fee_points > 0) {
            await supabase.rpc('award_points', {
              _user_id: p.user_id,
              _amount: tournament.entry_fee_points,
              _type: 'tournament_refund',
              _reference_id: tournament.id,
              _description: `Refund for cancelled tournament: ${tournament.name}`,
            });
          }
          if (tournament.entry_fee_aed > 0) {
            await (supabase.rpc as any)('credit_aed', {
              _user_id: p.user_id,
              _amount: tournament.entry_fee_aed,
              _type: 'tournament_refund_aed',
              _reference_id: tournament.id,
              _description: `AED refund for cancelled tournament: ${tournament.name}`,
            });
          }
        }
      }

      await supabase.from('matches').delete().eq('tournament_id', tournament.id);

      const { error } = await supabase
        .from('tournaments')
        .update({ status: 'cancelled' as any })
        .eq('id', tournament.id);
      if (error) throw error;

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'CANCELLED',
        performed_by: userId,
        metadata: { refunded_participants: participants?.length ?? 0 },
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'TOURNAMENT',
        entity_id: tournament.id,
        action: 'CANCELLED',
        metadata: { refunded_participants: participants?.length ?? 0 },
      });

      // Notify all participants about cancellation (in-app + email via DB trigger)
      if (participants) {
        const bp = tournament.entry_fee_points;
        const aed = tournament.entry_fee_aed;
        let refundSummary: string;
        if (bp > 0 && aed > 0) {
          refundSummary = `Your ${bp} BP and ${aed} AED entry fees have been refunded to your wallet.`;
        } else if (bp > 0) {
          refundSummary = `Your ${bp} BP entry fee has been refunded to your wallet.`;
        } else if (aed > 0) {
          refundSummary = `Your ${aed} AED entry fee has been refunded to your wallet.`;
        } else {
          refundSummary = 'No entry fee was charged.';
        }

        for (const p of participants) {
          try {
            await supabase.rpc('notify_user' as any, {
              _user_id: p.user_id,
              _type: 'tournament_cancelled',
              _title: `Tournament cancelled: ${tournament.name}`,
              _message: `The tournament "${tournament.name}" has been cancelled by an admin. ${refundSummary}`,
              _link: '/tournaments',
            });
          } catch (notifyErr) {
            console.error('Failed to notify participant of cancellation', p.user_id, notifyErr);
          }
        }
      }

      toast.success(`Tournament cancelled. ${participants?.length ?? 0} participant(s) refunded.`);
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to cancel tournament');
    } finally {
      setActionLoading(null);
    }
  };

  const executeDelete = async (tournament: AdminTournament) => {
    if (!userId) return;
    if (tournament.status !== 'draft') {
      toast.error('Can only delete draft tournaments');
      return;
    }
    setActionLoading(tournament.id);
    try {
      // Insert audit log before delete since the tournament will be gone after
      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'TOURNAMENT',
        entity_id: tournament.id,
        action: 'DELETED',
        metadata: { tournament_name: tournament.name },
      });

      const { error } = await supabase.from('tournaments').delete().eq('id', tournament.id);
      if (error) throw error;
      toast.success('Tournament deleted');
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to delete tournament');
    } finally {
      setActionLoading(null);
    }
  };

  // Public-facing handlers that trigger confirmation dialogs
  const handleFinalizeTournament = useCallback((tournament: AdminTournament) => {
    setConfirmAction({
      type: 'finalize',
      tournament,
      title: 'Finalize Tournament',
      description: `Are you sure you want to finalize "${tournament.name}"? This will award the winner their prize points and lock the tournament results. This action cannot be undone.`,
    });
  }, []);

  const handleCancelTournament = useCallback((tournament: AdminTournament) => {
    setConfirmAction({
      type: 'cancel',
      tournament,
      title: 'Cancel Tournament',
      description: `Are you sure you want to cancel "${tournament.name}"? All participants will be refunded their entry fees, and all matches will be deleted. This action cannot be undone.`,
    });
  }, []);

  const handleDeleteTournament = useCallback((tournament: AdminTournament, onNavigateAfter?: () => void) => {
    setConfirmAction({
      type: 'delete',
      tournament,
      title: 'Delete Tournament',
      description: `Are you sure you want to permanently delete "${tournament.name}"? This action cannot be undone.`,
      onNavigateAfter,
    });
  }, []);

  const handleDisqualifyPlayer = useCallback((tournament: AdminTournament, playerId: string, playerName: string) => {
    setConfirmAction({
      type: 'disqualify',
      tournament,
      title: 'Disqualify Player',
      description: `Are you sure you want to disqualify "${playerName}" from "${tournament.name}"? Their current match will be forfeited and entry fees will NOT be refunded. This action cannot be undone.`,
      extra: { playerId, playerName },
    });
  }, []);

  const executeDisqualify = async (tournament: AdminTournament, playerId: string) => {
    if (!userId) return;
    setActionLoading(tournament.id);
    try {
      // Mark participant as disqualified
      await supabase
        .from('participants')
        .update({ disqualified: true } as any)
        .eq('tournament_id', tournament.id)
        .eq('user_id', playerId);

      // Find active match for this player
      const { data: activeMatches } = await supabase
        .from('matches')
        .select('*')
        .eq('tournament_id', tournament.id)
        .in('status', ['pending', 'in_progress', 'result_uploaded', 'pending_review'])
        .or(`player1_id.eq.${playerId},player2_id.eq.${playerId}`);

      if (activeMatches && activeMatches.length > 0) {
        const match = activeMatches[0];
        const opponentId = match.player1_id === playerId ? match.player2_id : match.player1_id;

        // Check if opponent is also disqualified
        const { data: opponentParticipant } = opponentId ? await supabase
          .from('participants')
          .select('disqualified')
          .eq('tournament_id', tournament.id)
          .eq('user_id', opponentId)
          .single() : { data: null };

        const opponentDQ = (opponentParticipant as any)?.disqualified === true;

        if (!opponentId || opponentDQ) {
          // Double DQ or no opponent: complete with no winner
          await supabase
            .from('matches')
            .update({ status: 'completed', winner_id: null } as any)
            .eq('id', match.id);

          // Propagate NULL to next round (empty slot)
          if (match.match_number) {
            const { data: allMatches } = await supabase
              .from('matches')
              .select('round, match_number')
              .eq('tournament_id', tournament.id);
            if (allMatches) {
              const firstRoundMatches = allMatches.filter(m => m.round === 1);
              const totalFirstRound = firstRoundMatches.length;
              const nextMatchNum = totalFirstRound + Math.ceil(match.match_number / 2);
              const slot = match.match_number % 2 === 1 ? 'player1_id' : 'player2_id';
              await supabase
                .from('matches')
                .update({ [slot]: null })
                .eq('tournament_id', tournament.id)
                .eq('match_number', nextMatchNum);

              // Check if next match now has one player and a null — auto-advance (walkover)
              const { data: nextMatch } = await supabase
                .from('matches')
                .select('*')
                .eq('tournament_id', tournament.id)
                .eq('match_number', nextMatchNum)
                .single();
              if (nextMatch) {
                const p1 = nextMatch.player1_id;
                const p2 = nextMatch.player2_id;
                if ((p1 && !p2) || (!p1 && p2)) {
                  const walkoverWinner = p1 || p2;
                  await supabase
                    .from('matches')
                    .update({ winner_id: walkoverWinner, status: 'completed' } as any)
                    .eq('id', nextMatch.id);
                  await advanceWinner(tournament.id, nextMatchNum, walkoverWinner!, allMatches);
                }
              }
            }
          }
        } else {
          // Normal DQ: opponent wins
          await supabase
            .from('matches')
            .update({ winner_id: opponentId, status: 'completed' } as any)
            .eq('id', match.id);

          // Advance opponent
          if (match.match_number) {
            const { data: allMatches } = await supabase
              .from('matches')
              .select('round, match_number')
              .eq('tournament_id', tournament.id);
            if (allMatches) {
              await advanceWinner(tournament.id, match.match_number, opponentId, allMatches);
            }
          }
        }
      }

      // Audit log
      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'PARTICIPANT',
        entity_id: playerId,
        action: 'DISQUALIFIED',
        metadata: { tournament_id: tournament.id },
      });

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'PLAYER_DISQUALIFIED',
        performed_by: userId,
        metadata: { player_id: playerId },
      });

      // Notify disqualified player
      await supabase.rpc('notify_user' as any, {
        _user_id: playerId,
        _type: 'disqualified',
        _title: "You've Been Disqualified",
        _message: `You have been disqualified from "${tournament.name}". Entry fees will not be refunded.`,
        _link: `/tournaments/${tournament.id}`,
      });

      toast.success('Player disqualified successfully');
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to disqualify player');
    } finally {
      setActionLoading(null);
    }
  };

  const executeArchive = async (tournament: AdminTournament) => {
    if (!userId) return;
    setActionLoading(tournament.id);
    try {
      const { error } = await supabase
        .from('tournaments')
        .update({ status: 'archived' as any })
        .eq('id', tournament.id);
      if (error) throw error;

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'ARCHIVED',
        performed_by: userId,
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: userId,
        entity_type: 'TOURNAMENT',
        entity_id: tournament.id,
        action: 'ARCHIVED',
      });

      toast.success('Tournament archived');
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to archive tournament');
    } finally {
      setActionLoading(null);
    }
  };

  const handleArchiveTournament = useCallback((tournament: AdminTournament) => {
    setConfirmAction({
      type: 'archive',
      tournament,
      title: 'Archive Tournament',
      description: `Are you sure you want to archive "${tournament.name}"? It will be hidden from the public tournament listing but remain accessible via direct link.`,
    });
  }, []);

  const executeConfirmedAction = useCallback(async () => {
    if (!confirmAction) return;
    const { type, tournament, onNavigateAfter, extra } = confirmAction;
    setConfirmAction(null);
    
    switch (type) {
      case 'finalize':
        await executeFinalize(tournament);
        break;
      case 'cancel':
        await executeCancel(tournament);
        break;
      case 'delete':
        await executeDelete(tournament);
        onNavigateAfter?.();
        break;
      case 'disqualify':
        if (extra?.playerId) await executeDisqualify(tournament, extra.playerId);
        break;
      case 'double_disqualify':
        if (extra?.matchId) {
          await executeDoubleDisqualify(tournament, extra.matchId, extra.player1Id, extra.player2Id);
        }
        break;
      case 'archive':
        await executeArchive(tournament);
        break;
    }
  }, [confirmAction, userId, onSuccess]);

  const dismissConfirmAction = useCallback(() => {
    setConfirmAction(null);
  }, []);

  const handleRearrangeBrackets = async (tournament: AdminTournament) => {
    if (!userId) return;
    setActionLoading(tournament.id);
    try {
      const { data: checkedIn, error: partError } = await supabase
        .from('participants')
        .select('user_id, checked_in')
        .eq('tournament_id', tournament.id);

      if (partError) throw partError;

      const checkedInParticipants = (checkedIn ?? []).filter(p => p.checked_in);

      if (checkedInParticipants.length < 2) {
        toast.error('Need at least 2 checked-in participants to rearrange');
        setActionLoading(null);
        return;
      }

      const notCheckedIn = (checkedIn ?? []).filter(p => !p.checked_in);
      for (const p of notCheckedIn) {
        if (tournament.entry_fee_points > 0) {
          await supabase.rpc('award_points', {
            _user_id: p.user_id,
            _amount: tournament.entry_fee_points,
            _type: 'tournament_refund',
            _reference_id: tournament.id,
            _description: `Refund (no check-in): ${tournament.name}`,
          });
        }
        if (tournament.entry_fee_aed > 0) {
          await (supabase.rpc as any)('credit_aed', {
            _user_id: p.user_id,
            _amount: tournament.entry_fee_aed,
            _type: 'tournament_refund_aed',
            _reference_id: tournament.id,
            _description: `AED refund (no check-in): ${tournament.name}`,
          });
        }
        await supabase.from('participants').delete()
          .eq('tournament_id', tournament.id)
          .eq('user_id', p.user_id);
      }

      await supabase.from('matches').delete().eq('tournament_id', tournament.id);

      const participantIds = checkedInParticipants.map(p => p.user_id);
      const bracketMatches = generateSingleEliminationBracket(participantIds);

      const startDate = tournament.start_date ? new Date(tournament.start_date) : new Date();
      const matchDuration = tournament.match_duration_minutes || 30;

      const matchInserts = bracketMatches.map(m => {
        const roundOffset = (m.round - 1) * matchDuration;
        const scheduledAt = new Date(startDate.getTime() + roundOffset * 60 * 1000);
        return {
          tournament_id: tournament.id,
          round: m.round,
          match_number: m.match_number,
          player1_id: m.player1_id,
          player2_id: m.player2_id,
          status: 'pending' as const,
          scheduled_at: scheduledAt.toISOString(),
        };
      });

      const { error: matchError } = await supabase.from('matches').insert(matchInserts);
      if (matchError) throw matchError;

      const byeMatches = bracketMatches.filter(
        m => m.round === 1 && ((m.player1_id && !m.player2_id) || (!m.player1_id && m.player2_id))
      );
      for (const bye of byeMatches) {
        const winnerId = bye.player1_id || bye.player2_id;
        await supabase.from('matches')
          .update({ winner_id: winnerId, status: 'completed' })
          .eq('tournament_id', tournament.id)
          .eq('match_number', bye.match_number);
        await advanceWinner(tournament.id, bye.match_number, winnerId!, bracketMatches);
      }

      await supabase.from('tournament_history').insert({
        tournament_id: tournament.id,
        action: 'REARRANGED_BRACKETS',
        performed_by: userId,
        metadata: {
          checked_in: checkedInParticipants.length,
          removed: notCheckedIn.length,
          matches_generated: bracketMatches.length,
        },
      });

      toast.success(`Brackets rearranged with ${checkedInParticipants.length} checked-in players. ${notCheckedIn.length} removed & refunded.`);
      onSuccess?.();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to rearrange brackets');
    } finally {
      setActionLoading(null);
    }
  };

  return {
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
  };
}
