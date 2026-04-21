import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  CheckCircle, XCircle, Loader2, Image as ImageIcon, 
  ClipboardCheck, History, Clock, ChevronDown, ChevronUp, Undo2
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { getNextMatchSlot } from '@/lib/bracketEngine';
import { useSignedProofUrl } from '@/hooks/useSignedProofUrl';
import { ProofViewer } from '@/components/tournament/ProofViewer';

function ProofLinkInline({ value, children, className }: { value: string | null | undefined; children: React.ReactNode; className?: string }) {
  if (!value) return null;
  return (
    <ProofViewer
      value={value}
      trigger={<span className={className}>{children}</span>}
    />
  );
}

function ProofImage({ value, alt, className }: { value: string | null | undefined; alt: string; className?: string }) {
  const url = useSignedProofUrl(value);
  if (!url) return null;
  return (
    <ProofViewer
      value={value}
      title={alt}
      trigger={<img src={url} alt={alt} className={`${className ?? ''} cursor-zoom-in`} />}
    />
  );
}

interface Match {
  id: string;
  tournament_id: string;
  round: number;
  match_number: number | null;
  player1_id: string | null;
  player2_id: string | null;
  player1_score: number | null;
  player2_score: number | null;
  winner_id: string | null;
  status: string;
  proof_image_url: string | null;
  proof_uploaded_by: string | null;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  player1_profile?: { username: string; display_name: string | null };
  player2_profile?: { username: string; display_name: string | null };
  player1_ign?: string | null;
  player2_ign?: string | null;
  reviewer_profile?: { username: string; display_name: string | null };
  tournament?: { name: string };
}

interface HistoryEntry {
  id: string;
  action: string;
  score: string | null;
  proof_image_url: string | null;
  created_at: string;
  performed_by: string;
}

interface PendingApprovalsProps {
  onUpdate: () => void;
}

export function PendingApprovals({ onUpdate }: PendingApprovalsProps) {
  const { user } = useAuth();
  const [matches, setMatches] = useState<Match[]>([]);
  const [pastMatches, setPastMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPastLoading, setIsPastLoading] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [scores, setScores] = useState({ player1: '', player2: '' });
  const [rejectionReason, setRejectionReason] = useState('');
  const [matchHistory, setMatchHistory] = useState<HistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [expandedPastMatch, setExpandedPastMatch] = useState<string | null>(null);
  const [pastMatchHistory, setPastMatchHistory] = useState<Record<string, HistoryEntry[]>>({});
  const [activeTab, setActiveTab] = useState('pending');
  const [undoLoading, setUndoLoading] = useState<string | null>(null);
  const [undoConfirmMatch, setUndoConfirmMatch] = useState<Match | null>(null);

  useEffect(() => {
    fetchPendingMatches();
  }, []);

  useEffect(() => {
    if (activeTab === 'past' && pastMatches.length === 0 && !isPastLoading) {
      fetchPastMatches();
    }
  }, [activeTab]);

  // Fetch history when a match is selected for review
  useEffect(() => {
    if (!selectedMatch) {
      setMatchHistory([]);
      return;
    }
    const fetchHistory = async () => {
      setHistoryLoading(true);
      const { data } = await supabase
        .from('match_history')
        .select('*')
        .eq('match_id', selectedMatch.id)
        .not('proof_image_url', 'is', null)
        .order('created_at', { ascending: false });
      setMatchHistory((data as HistoryEntry[]) ?? []);
      setHistoryLoading(false);
    };
    fetchHistory();
  }, [selectedMatch?.id]);

  const enrichMatchesWithProfiles = async (rawMatches: any[], includeReviewer = false) => {
    return Promise.all(
      rawMatches.map(async (match) => {
        const profiles: Record<string, any> = {};
        
        if (match.player1_id) {
          const { data: p1 } = await supabase
            .from('profiles')
            .select('username, display_name')
            .eq('user_id', match.player1_id)
            .single();
          if (p1) profiles.player1_profile = p1;
        }
        
        if (match.player2_id) {
          const { data: p2 } = await supabase
            .from('profiles')
            .select('username, display_name')
            .eq('user_id', match.player2_id)
            .single();
          if (p2) profiles.player2_profile = p2;
        }

        // Fetch IGNs from participants table
        if (match.player1_id) {
          const { data: p1Part } = await supabase
            .from('participants')
            .select('in_game_username')
            .eq('tournament_id', match.tournament_id)
            .eq('user_id', match.player1_id)
            .single();
          if (p1Part) profiles.player1_ign = p1Part.in_game_username;
        }
        if (match.player2_id) {
          const { data: p2Part } = await supabase
            .from('participants')
            .select('in_game_username')
            .eq('tournament_id', match.tournament_id)
            .eq('user_id', match.player2_id)
            .single();
          if (p2Part) profiles.player2_ign = p2Part.in_game_username;
        }

        if (includeReviewer && match.reviewed_by) {
          const { data: rev } = await supabase
            .from('profiles')
            .select('username, display_name')
            .eq('user_id', match.reviewed_by)
            .single();
          if (rev) profiles.reviewer_profile = rev;
        }

        return { ...match, ...profiles };
      })
    );
  };

  const fetchPendingMatches = async () => {
    setIsLoading(true);
    
    const { data, error } = await supabase
      .from('matches')
      .select(`*, tournament:tournaments(name)`)
      .eq('status', 'pending_review')
      .order('updated_at', { ascending: false });

    if (error) {
      toast.error('Failed to fetch pending matches');
      setIsLoading(false);
      return;
    }

    const matchesWithProfiles = await enrichMatchesWithProfiles(data ?? []);
    setMatches(matchesWithProfiles);
    setIsLoading(false);
  };

  const fetchPastMatches = async () => {
    setIsPastLoading(true);

    const { data, error } = await supabase
      .from('matches')
      .select(`*, tournament:tournaments(name)`)
      .in('status', ['completed', 'rejected'])
      .not('reviewed_by', 'is', null)
      .order('reviewed_at', { ascending: false })
      .limit(50);

    if (error) {
      toast.error('Failed to fetch past approvals');
      setIsPastLoading(false);
      return;
    }

    const matchesWithProfiles = await enrichMatchesWithProfiles(data ?? [], true);
    setPastMatches(matchesWithProfiles);
    setIsPastLoading(false);
  };

  const fetchPastMatchHistory = async (matchId: string) => {
    if (pastMatchHistory[matchId]) return;
    const { data } = await supabase
      .from('match_history')
      .select('*')
      .eq('match_id', matchId)
      .order('created_at', { ascending: false });
    setPastMatchHistory(prev => ({ ...prev, [matchId]: (data as HistoryEntry[]) ?? [] }));
  };

  const toggleExpandPastMatch = (matchId: string) => {
    if (expandedPastMatch === matchId) {
      setExpandedPastMatch(null);
    } else {
      setExpandedPastMatch(matchId);
      fetchPastMatchHistory(matchId);
    }
  };

  const advanceWinner = async (tournamentId: string, currentMatchNumber: number, winnerId: string) => {
    const { data: allMatches } = await supabase
      .from('matches')
      .select('match_number, round')
      .eq('tournament_id', tournamentId)
      .eq('round', 1);

    if (!allMatches) return;

    const totalFirstRound = allMatches.length;
    const nextMatchNum = totalFirstRound + Math.ceil(currentMatchNumber / 2);
    const slot = currentMatchNumber % 2 === 1 ? 'player1_id' : 'player2_id';

    const { data: nextMatch } = await supabase
      .from('matches')
      .select('id')
      .eq('tournament_id', tournamentId)
      .eq('match_number', nextMatchNum)
      .single();

    if (nextMatch) {
      await supabase
        .from('matches')
        .update({ [slot]: winnerId })
        .eq('tournament_id', tournamentId)
        .eq('match_number', nextMatchNum);
    }
  };

  const handleApprove = async () => {
    if (!selectedMatch || !user) return;
    if (!scores.player1 || !scores.player2) {
      toast.error('Please enter scores for both players');
      return;
    }

    setActionLoading(true);
    try {
      const player1Score = parseInt(scores.player1);
      const player2Score = parseInt(scores.player2);
      const winnerId = player1Score > player2Score ? selectedMatch.player1_id : selectedMatch.player2_id;

      const { error } = await supabase
        .from('matches')
        .update({
          player1_score: player1Score,
          player2_score: player2Score,
          winner_id: winnerId,
          status: 'completed',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', selectedMatch.id);

      if (error) throw error;

      if (winnerId && selectedMatch.match_number) {
        await advanceWinner(selectedMatch.tournament_id, selectedMatch.match_number, winnerId);
      }

      if (winnerId) {
        const { data: tournament } = await supabase
          .from('tournaments')
          .select('points_per_match_win, name')
          .eq('id', selectedMatch.tournament_id)
          .single();

        const { error: bpErr } = await supabase.rpc('award_points', {
          _user_id: winnerId,
          _amount: 5,
          _type: 'default_match_win',
          _reference_id: selectedMatch.id,
          _description: `Match win bonus in ${tournament?.name ?? 'tournament'}`,
        });
        if (bpErr) console.error('Failed to award default match win BP:', bpErr);

        const { error: xpErr } = await supabase.rpc('award_xp' as any, {
          _user_id: winnerId,
          _amount: 10,
          _type: 'match_win_xp',
          _reference_id: selectedMatch.id,
          _description: `Match win XP in ${tournament?.name ?? 'tournament'}`,
        });
        if (xpErr) console.error('Failed to award match win XP:', xpErr);

        const pts = tournament?.points_per_match_win ?? 10;
        if (pts > 0) {
          await supabase.rpc('award_points', {
            _user_id: winnerId,
            _amount: pts,
            _type: 'match_win',
            _reference_id: selectedMatch.id,
            _description: `Won match in ${tournament?.name ?? 'tournament'}`,
          });
        }
      }

      await supabase.from('match_history').insert({
        match_id: selectedMatch.id,
        action: 'APPROVED',
        performed_by: user.id,
        winner_id: winnerId,
        score: `${player1Score}-${player2Score}`,
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        entity_type: 'MATCH',
        entity_id: selectedMatch.id,
        action: 'APPROVED',
        metadata: { player1_score: player1Score, player2_score: player2Score, winner_id: winnerId },
      });

      toast.success('Match result approved! Winner advanced and BP awarded.');
      setSelectedMatch(null);
      setScores({ player1: '', player2: '' });
      fetchPendingMatches();
      onUpdate();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to approve match');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedMatch || !user) return;
    if (!rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('matches')
        .update({
          status: 'rejected',
          rejection_reason: rejectionReason,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', selectedMatch.id);

      if (error) throw error;

      await supabase.from('match_history').insert({
        match_id: selectedMatch.id,
        action: 'REJECTED',
        performed_by: user.id,
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        entity_type: 'MATCH',
        entity_id: selectedMatch.id,
        action: 'REJECTED',
        reason: rejectionReason,
      });

      // Notify the proof submitter that their result was rejected
      if (selectedMatch.proof_uploaded_by) {
        await supabase.rpc('notify_user' as any, {
          _user_id: selectedMatch.proof_uploaded_by,
          _type: 'match_result_rejected',
          _title: 'Match Result Rejected',
          _message: `Your proof for Match #${selectedMatch.match_number ?? ''} in "${selectedMatch.tournament?.name ?? 'tournament'}" was rejected. Reason: ${rejectionReason}. Please re-submit.`,
          _link: `/tournaments/${selectedMatch.tournament_id}`,
        });
      }

      toast.success('Match rejected. Players can resubmit.');
      setSelectedMatch(null);
      setRejectionReason('');
      fetchPendingMatches();
      onUpdate();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to reject match');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUndoApproval = async () => {
    if (!undoConfirmMatch || !user) return;
    const matchId = undoConfirmMatch.id;
    setUndoConfirmMatch(null);
    setUndoLoading(matchId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await supabase.functions.invoke('undo-match-approval', {
        body: { match_id: matchId, reason: 'Admin undid approval' },
      });
      if (res.error) throw new Error(res.error.message ?? 'Failed to undo');
      if (res.data?.error) throw new Error(res.data.error);
      toast.success('Match approval undone. It is back in pending review.');
      fetchPendingMatches();
      fetchPastMatches();
      onUpdate();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to undo approval');
    } finally {
      setUndoLoading(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const renderPendingContent = () => (
    <div className="space-y-4">
      {matches.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="py-12 text-center">
            <ClipboardCheck className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No pending approvals</p>
          </CardContent>
        </Card>
      ) : (
        matches.map((match) => (
          <Card key={match.id} className="glass-card border-warning/30">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {match.tournament?.name} • Round {match.round}
                  </p>
                  <div className="flex items-center gap-4">
                    <span className="font-medium">
                      {match.player1_profile?.display_name ?? match.player1_profile?.username ?? 'Player 1'}
                    </span>
                    <span className="text-muted-foreground">vs</span>
                    <span className="font-medium">
                      {match.player2_profile?.display_name ?? match.player2_profile?.username ?? 'Player 2'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {match.proof_image_url && (
                    <ProofLinkInline
                      value={match.proof_image_url}
                      className="text-primary hover:underline text-sm flex items-center gap-1"
                    >
                      <ImageIcon className="h-4 w-4" />
                      View Proof
                    </ProofLinkInline>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedMatch(match)}
                  >
                    Review
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );

  const renderPastContent = () => (
    <div className="space-y-4">
      {isPastLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : pastMatches.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="py-12 text-center">
            <History className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No past approvals yet</p>
          </CardContent>
        </Card>
      ) : (
        pastMatches.map((match) => {
          const isExpanded = expandedPastMatch === match.id;
          const history = pastMatchHistory[match.id];
          const wasApproved = match.status === 'completed';
          const reviewerName = match.reviewer_profile?.display_name ?? match.reviewer_profile?.username ?? 'Unknown';

          return (
            <Card key={match.id} className="glass-card">
              <CardContent className="py-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">
                      {match.tournament?.name} • Round {match.round}
                    </p>
                    <div className="flex items-center gap-4">
                      <span className={`font-medium ${match.winner_id === match.player1_id ? 'text-primary' : ''}`}>
                        {match.player1_profile?.display_name ?? match.player1_profile?.username ?? 'Player 1'}
                        {match.player1_score != null && <span className="ml-1 text-sm">({match.player1_score})</span>}
                      </span>
                      <span className="text-muted-foreground">vs</span>
                      <span className={`font-medium ${match.winner_id === match.player2_id ? 'text-primary' : ''}`}>
                        {match.player2_profile?.display_name ?? match.player2_profile?.username ?? 'Player 2'}
                        {match.player2_score != null && <span className="ml-1 text-sm">({match.player2_score})</span>}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant={wasApproved ? 'default' : 'destructive'} className="text-xs">
                      {wasApproved ? (
                        <><CheckCircle className="h-3 w-3 mr-1" /> Approved</>
                      ) : (
                        <><XCircle className="h-3 w-3 mr-1" /> Rejected</>
                      )}
                    </Badge>
                    {wasApproved && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs gap-1 border-warning/50 text-warning hover:bg-warning/10"
                        onClick={() => setUndoConfirmMatch(match)}
                        disabled={undoLoading === match.id}
                      >
                        {undoLoading === match.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Undo2 className="h-3 w-3" />
                        )}
                        Undo
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleExpandPastMatch(match.id)}
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>Reviewed by: <span className="text-foreground font-medium">{reviewerName}</span></span>
                  {match.reviewed_at && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {format(new Date(match.reviewed_at), 'MMM d, yyyy h:mm a')}
                    </span>
                  )}
                </div>

                {!wasApproved && match.rejection_reason && (
                  <div className="rounded-md bg-destructive/10 border border-destructive/20 p-2.5 text-sm">
                    <span className="font-medium text-destructive">Rejection reason:</span>{' '}
                    <span className="text-muted-foreground">{match.rejection_reason}</span>
                  </div>
                )}

                {isExpanded && (
                  <div className="pt-2 border-t border-border space-y-2">
                    {match.proof_image_url && (
                      <div className="aspect-video rounded-lg overflow-hidden bg-muted max-w-sm">
                        <ProofImage
                          value={match.proof_image_url}
                          alt="Match proof"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}

                    {history ? (
                      history.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                            <History className="h-4 w-4" />
                            Full History ({history.length})
                          </p>
                          <ScrollArea className="max-h-[200px]">
                            <div className="space-y-2 pr-3">
                              {history.map((entry) => (
                                <div key={entry.id} className="rounded-md border border-border bg-muted/30 p-3 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <Badge variant="secondary" className="capitalize text-[11px]">
                                      {(entry.action || '').replace(/_/g, ' ')}
                                    </Badge>
                                    <span className="text-[11px] text-muted-foreground">
                                      {format(new Date(entry.created_at), 'MMM d, h:mm a')}
                                    </span>
                                  </div>
                                  {entry.score && (
                                    <p className="text-xs text-muted-foreground">Score: <span className="text-foreground font-medium">{entry.score}</span></p>
                                  )}
                                  {entry.proof_image_url && (
                                    <ProofLinkInline
                                      value={entry.proof_image_url}
                                      className="flex items-center gap-1 text-xs text-primary hover:underline"
                                    >
                                      <ImageIcon className="h-3 w-3" />
                                      View Proof Image
                                    </ProofLinkInline>
                                  )}
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No history entries</p>
                      )
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading history...
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending" className="gap-1.5">
            <ClipboardCheck className="h-4 w-4" />
            Pending {matches.length > 0 && <Badge variant="destructive" className="ml-1 text-[10px] px-1.5 py-0">{matches.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="past" className="gap-1.5">
            <History className="h-4 w-4" />
            Past Approvals
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {renderPendingContent()}
        </TabsContent>

        <TabsContent value="past">
          {renderPastContent()}
        </TabsContent>
      </Tabs>

      {/* Review Dialog */}
      <Dialog open={!!selectedMatch} onOpenChange={(open) => !open && setSelectedMatch(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Match Result</DialogTitle>
            <DialogDescription>
              Review the proof and enter the final scores to approve, or reject with a reason.
            </DialogDescription>
          </DialogHeader>

          {selectedMatch && (
            <div className="space-y-4">
              {/* Latest proof */}
              {selectedMatch.proof_image_url && (
                <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                  <ProofImage
                    value={selectedMatch.proof_image_url}
                    alt="Match proof"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              {/* All upload history */}
              {matchHistory.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <History className="h-4 w-4" />
                    All Uploads ({matchHistory.length})
                  </div>
                  <ScrollArea className="max-h-[200px]">
                    <div className="space-y-2 pr-3">
                      {matchHistory.map((entry) => (
                        <div key={entry.id} className="rounded-md border border-border bg-muted/30 p-3 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <Badge variant="secondary" className="capitalize text-[11px]">
                              {(entry.action || '').replace(/_/g, ' ')}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground">
                              {format(new Date(entry.created_at), 'MMM d, h:mm a')}
                            </span>
                          </div>
                          {entry.score && (
                            <p className="text-xs text-muted-foreground">Score: <span className="text-foreground font-medium">{entry.score}</span></p>
                          )}
                          <ProofLinkInline
                            value={entry.proof_image_url}
                            className="flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <ImageIcon className="h-3 w-3" />
                            View Proof Image
                          </ProofLinkInline>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
              {historyLoading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading upload history...
                </div>
              )}

              {/* Player IGN info */}
              <div className="rounded-md bg-muted/30 border border-border p-3 space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">In-Game Names</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">{selectedMatch.player1_profile?.display_name ?? selectedMatch.player1_profile?.username ?? 'Player 1'}</p>
                    <p className="text-sm font-medium text-foreground">{selectedMatch.player1_ign || '—'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{selectedMatch.player2_profile?.display_name ?? selectedMatch.player2_profile?.username ?? 'Player 2'}</p>
                    <p className="text-sm font-medium text-foreground">{selectedMatch.player2_ign || '—'}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>
                    {selectedMatch.player1_profile?.display_name ?? 'Player 1'} Score
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    value={scores.player1}
                    onChange={(e) => setScores(prev => ({ ...prev, player1: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>
                    {selectedMatch.player2_profile?.display_name ?? 'Player 2'} Score
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    value={scores.player2}
                    onChange={(e) => setScores(prev => ({ ...prev, player2: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Rejection Reason (if rejecting)</Label>
                <Textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Proof unclear, scores don't match..."
                  rows={2}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  variant="neon"
                  className="flex-1"
                  onClick={handleApprove}
                  disabled={actionLoading}
                >
                  {actionLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Approve
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleReject}
                  disabled={actionLoading}
                >
                  {actionLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <XCircle className="h-4 w-4 mr-2" />
                  )}
                  Reject
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Undo Confirmation Dialog */}
      <Dialog open={!!undoConfirmMatch} onOpenChange={(open) => !open && setUndoConfirmMatch(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Undo Match Approval</DialogTitle>
            <DialogDescription>
              This will revert the match back to pending review, reverse the BP and XP rewards given to the winner, and remove the winner from the next bracket slot. Are you sure?
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => setUndoConfirmMatch(null)}>
              Cancel
            </Button>
            <Button variant="destructive" className="flex-1" onClick={handleUndoApproval}>
              <Undo2 className="h-4 w-4 mr-2" />
              Undo Approval
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
