import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAdminTournamentActions } from '@/hooks/useAdminTournamentActions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { PlatformLogo } from '@/components/platform/PlatformLogo';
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
  Plus, Trophy, Play, Flag, Loader2, Trash2,
  Users, Medal, Coins, Clock, Calendar, Ticket, XCircle, RefreshCw,
  LayoutGrid, List, Archive, Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { BpIcon } from '@/components/BpIcon';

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
  points_per_match_win: number;
  points_per_tournament_win: number;
  cover_image_url: string | null;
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

interface TournamentManagementProps {
  onUpdate: () => void;
}

const statusColors: Record<string, string> = {
  draft:     'bg-muted text-muted-foreground',
  open:      'bg-success/20 text-success border border-success/40',
  started:   'bg-warning/20 text-warning border border-warning/40',
  finalized: 'bg-primary/20 text-primary border border-primary/40',
  cancelled: 'bg-destructive/20 text-destructive border border-destructive/40',
  archived:  'bg-muted/50 text-muted-foreground border border-border/40',
};

export function TournamentManagement({ onUpdate }: TournamentManagementProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [participantCounts, setParticipantCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGame, setFilterGame] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPlatform, setFilterPlatform] = useState('all');
  const [filterFee, setFilterFee] = useState('all');

  const SUPPORTED_GAMES = ['EA SPORTS FC™ 25', 'EA SPORTS FC™ 26', 'Tekken 8', 'Valorant 1v1'] as const;

  const filteredTournaments = tournaments.filter((t) => {
    if (searchQuery && !t.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterGame !== 'all' && t.game !== filterGame) return false;
    if (filterStatus !== 'all' && t.status !== filterStatus) return false;
    if (filterPlatform !== 'all' && (t.platform ?? 'PlayStation') !== filterPlatform) return false;
    if (filterFee === 'free' && (t.entry_fee_points > 0 || t.entry_fee_aed > 0)) return false;
    if (filterFee === 'paid' && t.entry_fee_points === 0 && t.entry_fee_aed === 0) return false;
    return true;
  });

  const refreshAll = () => {
    fetchTournaments();
    onUpdate();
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
    handleArchiveTournament,
  } = useAdminTournamentActions({ userId: user?.id, onSuccess: refreshAll });

  const fetchTournaments = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('tournaments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Failed to fetch tournaments');
    } else {
      setTournaments((data ?? []) as Tournament[]);
      const ids = (data ?? []).map((t: any) => t.id);
      if (ids.length > 0) {
        const { data: parts } = await supabase
          .from('participants')
          .select('tournament_id')
          .in('tournament_id', ids);
        const counts: Record<string, number> = {};
        (parts ?? []).forEach(p => {
          counts[p.tournament_id] = (counts[p.tournament_id] || 0) + 1;
        });
        setParticipantCounts(counts);
      }
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchTournaments();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Create Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/30 p-0.5">
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'card' ? 'default' : 'ghost'}
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => setViewMode('card')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
        <Button variant="neon" asChild>
          <Link to="/admin/create-tournament">
            <Plus className="h-4 w-4 mr-2" />
            Create Tournament
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative w-[200px] flex-shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tournaments..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Select value={filterGame} onValueChange={setFilterGame}>
          <SelectTrigger className="filter-pill-trigger">
            <SelectValue placeholder="All Games" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Games</SelectItem>
            {SUPPORTED_GAMES.map((g) => (
              <SelectItem key={g} value={g}>{g}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="filter-pill-trigger">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="started">Started</SelectItem>
            <SelectItem value="finalized">Finalized</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterPlatform} onValueChange={setFilterPlatform}>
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
        <Select value={filterFee} onValueChange={setFilterFee}>
          <SelectTrigger className="filter-pill-trigger">
            <SelectValue placeholder="All Fees" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Fees</SelectItem>
            <SelectItem value="free">Free</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tournament List / Card View */}
      {filteredTournaments.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="py-12 text-center">
            <Trophy className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">
              {tournaments.length === 0 ? 'No tournaments yet. Create your first one!' : 'No tournaments match your filters.'}
            </p>
          </CardContent>
        </Card>
      ) : viewMode === 'list' ? (
        <div className="space-y-4">
          {filteredTournaments.map((tournament) => {
            const pCount = participantCounts[tournament.id] || 0;
            const hasEntryFee = tournament.entry_fee_points > 0 || tournament.entry_fee_aed > 0;
            const hasPrize = (tournament.prize_1st_points ?? 0) > 0 || (tournament.prize_1st_aed ?? 0) > 0;

            return (
            <Card
              key={tournament.id}
              className="glass-card cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => navigate(`/tournaments/${tournament.id}`)}
            >
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <Badge className={statusColors[tournament.status]}>
                        {tournament.status}
                      </Badge>
                      <h3 className="font-display text-lg truncate">{tournament.name}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span>{tournament.game}</span>
                      <span className="inline-flex items-center rounded-md border border-border/60 bg-muted/20 px-2 py-1">
                        <PlatformLogo platform={tournament.platform} size="md" />
                      </span>
                      <span>Single Elimination</span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {pCount}/{tournament.max_participants ?? '∞'}
                      </span>
                      {tournament.start_date && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {format(new Date(tournament.start_date), 'MMM d, yyyy · HH:mm')}
                        </span>
                      )}
                    </div>
                    {/* Extra details row */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs">
                      {hasEntryFee ? (
                        <span className="flex items-center gap-1 text-warning">
                          <Ticket className="h-3 w-3" />
                          {tournament.entry_fee_points > 0 && <>{tournament.entry_fee_points} <BpIcon size={12} /></>}
                          {tournament.entry_fee_points > 0 && tournament.entry_fee_aed > 0 && ' + '}
                          {tournament.entry_fee_aed > 0 && `${tournament.entry_fee_aed} AED`}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-success">
                          <Ticket className="h-3 w-3" />
                          Free
                        </span>
                      )}
                      {hasPrize && (
                        <span className="flex items-center gap-1 text-primary">
                          <Trophy className="h-3 w-3" />
                          🥇 {(tournament.prize_1st_points ?? 0) > 0 && <>{tournament.prize_1st_points} <BpIcon size={12} /></>}
                          {(tournament.prize_1st_points ?? 0) > 0 && (tournament.prize_1st_aed ?? 0) > 0 && ' + '}
                          {(tournament.prize_1st_aed ?? 0) > 0 && `${tournament.prize_1st_aed} AED`}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Medal className="h-3 w-3" />
                        {tournament.points_per_match_win} <BpIcon size={12} />/win
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 ml-4 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {tournament.status === 'draft' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenRegistration(tournament)}
                          disabled={actionLoading === tournament.id}
                        >
                          {actionLoading === tournament.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Users className="h-4 w-4 mr-1" />
                              Open Registration
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteTournament(tournament)}
                          disabled={actionLoading === tournament.id}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}

                    {tournament.status === 'open' && (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleStartTournament(tournament)}
                          disabled={actionLoading === tournament.id}
                        >
                          {actionLoading === tournament.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Play className="h-4 w-4 mr-1" />
                              Start
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRearrangeBrackets(tournament)}
                          disabled={actionLoading === tournament.id}
                        >
                          <RefreshCw className="h-4 w-4 mr-1" />
                          Rearrange
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCancelTournament(tournament)}
                          disabled={actionLoading === tournament.id}
                          className="text-destructive hover:text-destructive"
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Cancel
                        </Button>
                      </>
                    )}

                    {tournament.status === 'started' && (
                      <Button
                        variant="gold"
                        size="sm"
                        onClick={() => handleFinalizeTournament(tournament)}
                        disabled={actionLoading === tournament.id}
                      >
                        {actionLoading === tournament.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Flag className="h-4 w-4 mr-1" />
                            Finalize
                          </>
                        )}
                      </Button>
                    )}

                    {(['finalized', 'completed', 'cancelled'].includes(tournament.status)) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleArchiveTournament(tournament)}
                        disabled={actionLoading === tournament.id}
                      >
                        {actionLoading === tournament.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Archive className="h-4 w-4 mr-1" />
                            Archive
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>
      ) : (
        /* Card Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTournaments.map((tournament) => {
            const pCount = participantCounts[tournament.id] || 0;
            const maxP = tournament.max_participants ?? 0;
            const fillPercent = maxP > 0 ? Math.round((pCount / maxP) * 100) : 0;
            const hasEntryFee = tournament.entry_fee_points > 0 || tournament.entry_fee_aed > 0;
            const hasPrize = (tournament.prize_1st_points ?? 0) > 0 || (tournament.prize_1st_aed ?? 0) > 0;

            return (
              <Card
                key={tournament.id}
                className="glass-card cursor-pointer hover:border-primary/40 transition-all hover:shadow-lg hover:shadow-primary/5 flex flex-col overflow-hidden"
                onClick={() => navigate(`/tournaments/${tournament.id}`)}
              >
                {/* Cover / Header Band */}
                <div className="relative h-28 overflow-hidden">
                  {tournament.cover_image_url ? (
                    <img
                      src={tournament.cover_image_url}
                      alt={tournament.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/30 via-primary/10 to-muted/50 flex items-center justify-center">
                      <Trophy className="h-10 w-10 text-primary/40" />
                    </div>
                  )}
                  <div className="absolute top-2 left-2">
                    <Badge className={statusColors[tournament.status]}>
                      {tournament.status}
                    </Badge>
                  </div>
                  <div className="absolute top-2 right-2">
                    <span className="inline-flex items-center rounded-md border border-border/60 bg-background/80 backdrop-blur-sm px-2 py-1">
                      <PlatformLogo platform={tournament.platform} size="md" />
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <CardContent className="flex-1 flex flex-col p-4 gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold truncate">{tournament.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{tournament.game}</p>
                  </div>

                  {/* Participant Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        Participants
                      </span>
                      <span className="font-medium text-foreground">{pCount}/{maxP || '∞'}</span>
                    </div>
                    {maxP > 0 && (
                      <Progress value={fillPercent} className="h-1.5" />
                    )}
                  </div>

                  {/* Schedule */}
                  {tournament.start_date && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(tournament.start_date), 'MMM d, yyyy · HH:mm')}
                    </div>
                  )}

                  {/* Prize & Fee Row */}
                  <div className="flex flex-wrap items-center gap-2 text-xs mt-auto">
                    {hasEntryFee ? (
                      <span className="flex items-center gap-1 text-warning">
                        <Ticket className="h-3 w-3" />
                        {tournament.entry_fee_points > 0 && <>{tournament.entry_fee_points} <BpIcon size={12} /></>}
                        {tournament.entry_fee_points > 0 && tournament.entry_fee_aed > 0 && ' + '}
                        {tournament.entry_fee_aed > 0 && `${tournament.entry_fee_aed} AED`}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-success">
                        <Ticket className="h-3 w-3" />
                        Free
                      </span>
                    )}
                    {hasPrize && (
                      <span className="flex items-center gap-1 text-primary">
                        <Trophy className="h-3 w-3" />
                        🥇 {(tournament.prize_1st_points ?? 0) > 0 && <>{tournament.prize_1st_points} <BpIcon size={12} /></>}
                        {(tournament.prize_1st_points ?? 0) > 0 && (tournament.prize_1st_aed ?? 0) > 0 && ' + '}
                        {(tournament.prize_1st_aed ?? 0) > 0 && `${tournament.prize_1st_aed} AED`}
                      </span>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40" onClick={(e) => e.stopPropagation()}>
                    {tournament.status === 'draft' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs flex-1"
                          onClick={() => handleOpenRegistration(tournament)}
                          disabled={actionLoading === tournament.id}
                        >
                          {actionLoading === tournament.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <>
                              <Users className="h-3 w-3 mr-1" />
                              Open
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteTournament(tournament)}
                          disabled={actionLoading === tournament.id}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </>
                    )}

                    {tournament.status === 'open' && (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          className="h-7 text-xs flex-1"
                          onClick={() => handleStartTournament(tournament)}
                          disabled={actionLoading === tournament.id}
                        >
                          {actionLoading === tournament.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <>
                              <Play className="h-3 w-3 mr-1" />
                              Start
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => handleRearrangeBrackets(tournament)}
                          disabled={actionLoading === tournament.id}
                        >
                          <RefreshCw className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          onClick={() => handleCancelTournament(tournament)}
                          disabled={actionLoading === tournament.id}
                        >
                          <XCircle className="h-3 w-3" />
                        </Button>
                      </>
                    )}

                    {tournament.status === 'started' && (
                      <Button
                        variant="gold"
                        size="sm"
                        className="h-7 text-xs flex-1"
                        onClick={() => handleFinalizeTournament(tournament)}
                        disabled={actionLoading === tournament.id}
                      >
                        {actionLoading === tournament.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <>
                            <Flag className="h-3 w-3 mr-1" />
                            Finalize
                          </>
                        )}
                      </Button>
                    )}

                    {(['finalized', 'completed', 'cancelled'].includes(tournament.status)) && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs flex-1"
                        onClick={() => handleArchiveTournament(tournament)}
                        disabled={actionLoading === tournament.id}
                      >
                        {actionLoading === tournament.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <>
                            <Archive className="h-3 w-3 mr-1" />
                            Archive
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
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
              className={confirmAction?.type === 'finalize' || confirmAction?.type === 'archive' ? '' : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'}
            >
              {confirmAction?.type === 'delete' ? 'Delete' : confirmAction?.type === 'cancel' ? 'Cancel Tournament' : confirmAction?.type === 'archive' ? 'Archive' : 'Finalize'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
