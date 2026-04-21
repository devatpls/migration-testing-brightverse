import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Swords, Upload, Loader2, Image as ImageIcon, Trophy, Clock, Timer, AlertTriangle, UserX, CheckCircle, History, ChevronDown, Gamepad2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { ProofViewer } from '@/components/tournament/ProofViewer';

function ProofLink({ value, label, iconSize = 'h-4 w-4', textSize = 'text-sm' }: { value: string | null | undefined; label: string; iconSize?: string; textSize?: string }) {
  if (!value) return null;
  return (
    <ProofViewer
      value={value}
      title={label}
      trigger={
        <span className={`flex items-center gap-2 ${textSize} text-primary hover:underline`}>
          <ImageIcon className={iconSize} />
          {label}
        </span>
      }
    />
  );
}

const ALLOWED_PROOF_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];
const ALLOWED_PROOF_ACCEPT = ALLOWED_PROOF_MIME_TYPES.join(',');

interface Participant {
  id: string;
  user_id: string;
  seed: number | null;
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
  proof_uploaded_by?: string | null;
  proof_reason?: string | null;
  proof_note?: string | null;
  scheduled_at: string | null;
  no_show_claimed_at?: string | null;
  no_show_claimed_by?: string | null;
}

interface MatchCardProps {
  match: Match;
  participants: Participant[];
  tournamentId: string;
  game?: string;
  matchDurationMinutes?: number;
  resultSubmissionMinutes?: number;
  isParticipant?: boolean;
  isAdmin?: boolean;
  canSeeIgn?: boolean;
  onUpdate: () => void;
}

const statusColors: Record<string, string> = {
  pending: 'bg-muted text-muted-foreground',
  in_progress: 'bg-warning/20 text-warning border border-warning/40',
  result_uploaded: 'bg-secondary/20 text-secondary border border-secondary/40',
  pending_review: 'bg-warning/20 text-warning border border-warning/40',
  approved: 'bg-success/20 text-success border border-success/40',
  rejected: 'bg-destructive/20 text-destructive border border-destructive/40',
  completed: 'bg-primary/20 text-primary border border-primary/40',
};

function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const NO_SHOW_COUNTDOWN_SECONDS = 5 * 60; // 5 minutes

export function MatchCard({ match, participants, tournamentId, game, matchDurationMinutes = 30, resultSubmissionMinutes = 30, isParticipant = false, isAdmin = false, canSeeIgn = false, onUpdate }: MatchCardProps) {
  const { user, isBanned } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [claimedScore, setClaimedScore] = useState({ player1: '', player2: '' });
  const [proofReason, setProofReason] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [noShowLoading, setNoShowLoading] = useState(false);
  const [uploadHistory, setUploadHistory] = useState<any[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const player1 = participants.find(p => p.user_id === match.player1_id);
  const player2 = participants.find(p => p.user_id === match.player2_id);
  
  const isPlayer = user && (match.player1_id === user.id || match.player2_id === user.id);
  const canUploadProof = isPlayer && !isBanned && !['completed', 'approved'].includes(match.status);
  // Proof images are private — only the uploader and admins may view.
  const isProofUploader = !!user && !!match.proof_uploaded_by && match.proof_uploaded_by === user.id;
  const canViewProof = isAdmin || isProofUploader;

  // Time calculations
  const startTime = match.scheduled_at ? new Date(match.scheduled_at) : null;
  const endTime = startTime ? new Date(startTime.getTime() + matchDurationMinutes * 60 * 1000) : null;
  const submissionDeadline = endTime ? new Date(endTime.getTime() + resultSubmissionMinutes * 60 * 1000) : null;

  const matchHasEnded = endTime ? now >= endTime.getTime() : false;
  const deadlineExpired = submissionDeadline ? now >= submissionDeadline.getTime() : false;
  const isResultPending = ['pending', 'in_progress', 'rejected'].includes(match.status);
  const showSubmissionCountdown = matchHasEnded && isResultPending && !deadlineExpired && submissionDeadline;
  const submissionSecondsLeft = submissionDeadline ? Math.max(0, Math.floor((submissionDeadline.getTime() - now) / 1000)) : 0;

  // No-show logic
  const halfMatchTime = startTime ? new Date(startTime.getTime() + (matchDurationMinutes * 60 * 1000) / 2) : null;
  const canClaimNoShow = isPlayer
    && ['pending', 'in_progress'].includes(match.status)
    && halfMatchTime
    && now >= halfMatchTime.getTime()
    && !match.no_show_claimed_at;

  const noShowActive = !!match.no_show_claimed_at && !!match.no_show_claimed_by;
  const noShowClaimedTime = match.no_show_claimed_at ? new Date(match.no_show_claimed_at).getTime() : 0;
  const noShowDeadline = noShowClaimedTime + NO_SHOW_COUNTDOWN_SECONDS * 1000;
  const noShowSecondsLeft = Math.max(0, Math.floor((noShowDeadline - now) / 1000));
  const noShowExpired = noShowActive && now >= noShowDeadline;

  // Is the current user the opponent (the one who needs to mark available)?
  const isNoShowOpponent = noShowActive && user && match.no_show_claimed_by !== user.id && isPlayer;
  // Is the current user the one who claimed no-show?
  const isNoShowClaimer = noShowActive && user && match.no_show_claimed_by === user.id;

  // Tick countdown every second when active
  useEffect(() => {
    const needsTick = showSubmissionCountdown || (noShowActive && !noShowExpired);
    if (!needsTick) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [showSubmissionCountdown, noShowActive, noShowExpired]);

  // Fetch upload history
  useEffect(() => {
    const fetchHistory = async () => {
      const { data } = await supabase
        .from('match_history')
        .select('*')
        .eq('match_id', match.id)
        .not('proof_image_url', 'is', null)
        .order('created_at', { ascending: false });
      setUploadHistory(data ?? []);
    };
    fetchHistory();
  }, [match.id, match.status]);

  // Auto-resolve no-show when countdown expires (claimer triggers)
  useEffect(() => {
    if (!noShowExpired || !isNoShowClaimer) return;
    handleResolveNoShow();
  }, [noShowExpired, isNoShowClaimer]);

  const handleClaimNoShow = async () => {
    if (!user) return;
    setNoShowLoading(true);
    try {
      const { error } = await supabase
        .from('matches')
        .update({
          no_show_claimed_at: new Date().toISOString(),
          no_show_claimed_by: user.id,
        } as any)
        .eq('id', match.id);
      if (error) throw error;

      await supabase.from('match_history').insert({
        match_id: match.id,
        action: 'NO_SHOW_CLAIMED',
        performed_by: user.id,
      });

      toast.success('No-show claimed. 5-minute countdown started.');
      onUpdate();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to claim no-show');
    } finally {
      setNoShowLoading(false);
    }
  };

  const handleMarkAvailable = async () => {
    if (!user) return;
    setNoShowLoading(true);
    try {
      const { error } = await supabase
        .from('matches')
        .update({
          no_show_claimed_at: null,
          no_show_claimed_by: null,
        } as any)
        .eq('id', match.id);
      if (error) throw error;

      await supabase.from('match_history').insert({
        match_id: match.id,
        action: 'NO_SHOW_CANCELLED',
        performed_by: user.id,
      });

      toast.success('Marked as available. No-show cancelled.');
      onUpdate();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to mark available');
    } finally {
      setNoShowLoading(false);
    }
  };

  const handleResolveNoShow = async () => {
    if (!user) return;
    setNoShowLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('resolve-no-show', {
        body: { match_id: match.id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success('Opponent did not show. You win this match!');
      onUpdate();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to resolve no-show');
    } finally {
      setNoShowLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileName = file.name.toLowerCase();
    const hasAllowedExt = /\.(jpe?g|png|webp|heic|heif)$/i.test(fileName);
    const hasAllowedMime = file.type && ALLOWED_PROOF_MIME_TYPES.includes(file.type);
    // Some Android cameras report empty MIME — fall back to extension check.
    if (!hasAllowedMime && !hasAllowedExt) {
      toast.error('Only JPG, PNG, WebP, HEIC, or HEIF images are allowed');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadProof = async () => {
    if (!selectedFile || !user) return;
    if (isBanned) {
      toast.error('Your account has been restricted from submitting match results.');
      return;
    }
    setIsUploading(true);

    try {
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${user.id}/${match.id}-${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('match-proofs')
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      // Store the relative storage path; we resolve to short-lived signed URLs at view time.
      const updatePayload: Record<string, unknown> = {
        proof_image_url: fileName,
        proof_uploaded_by: user.id,
        proof_uploaded_at: new Date().toISOString(),
        proof_reason: proofReason,
        proof_note: proofNote.trim() || null,
      };
      // Only change status to pending_review if not already in review
      if (['pending', 'in_progress', 'rejected'].includes(match.status)) {
        updatePayload.status = 'pending_review';
      }

      const { error: updateError } = await supabase
        .from('matches')
        .update(updatePayload)
        .eq('id', match.id);

      if (updateError) throw updateError;

      await supabase
        .from('match_history')
        .insert({
          match_id: match.id,
          action: proofReason || 'RESULT_UPLOADED',
          performed_by: user.id,
          score: `${claimedScore.player1}-${claimedScore.player2}`,
          proof_image_url: fileName,
        });

      toast.success('Proof uploaded! Waiting for admin approval.');
      setUploadDialogOpen(false);
      setSelectedFile(null);
      setProofReason('');
      setProofNote('');
      onUpdate();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to upload proof');
    } finally {
      setIsUploading(false);
    }
  };

  const isCompleted = ['completed', 'approved'].includes(match.status);
  const statusLabel = match.status.replace(/_/g, ' ');

  return (
    <div
      className="rounded-[10px] border border-[#076BDD] overflow-hidden"
      style={{ background: 'linear-gradient(0deg, rgba(7,107,221,0.2) 0%, rgba(0,0,0,0.2) 100%)' }}
    >
      {/* Header: Round · Match + Schedule */}
      <div className="text-center py-2 px-4">
        <p className="font-body font-bold text-sm text-white">
          Round {match.round} {match.match_number ? `· Match ${match.match_number}` : ''}
        </p>
        {startTime && endTime && (
          <div className="flex items-center justify-center gap-4 text-[11px] text-white/60 mt-0.5">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Start : {format(startTime, 'MMM d, h:mm a')}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              End : {format(endTime, 'h:mm a')}
            </span>
          </div>
        )}
      </div>

      {/* Submission countdown */}
      {showSubmissionCountdown && (
        <div className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs">
          <Timer className="h-3.5 w-3.5 text-warning animate-pulse" />
          <span className="text-warning font-medium">
            Submit results within: {formatCountdown(submissionSecondsLeft)}
          </span>
        </div>
      )}

      {/* Deadline expired warning */}
      {deadlineExpired && isResultPending && (
        <div className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs">
          <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
          <span className="text-destructive font-medium">Submission deadline has passed</span>
        </div>
      )}

      {/* No-show countdown banner */}
      {noShowActive && !noShowExpired && ['pending', 'in_progress'].includes(match.status) && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <UserX className="h-3.5 w-3.5 text-destructive animate-pulse" />
            <span className="text-destructive font-medium">
              No-show claimed • Auto-win in: {formatCountdown(noShowSecondsLeft)}
            </span>
          </div>
          {isNoShowOpponent && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-3 text-[11px] border-green-500/50 text-green-500 hover:bg-green-500/10"
              onClick={handleMarkAvailable}
              disabled={noShowLoading}
            >
              {noShowLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3 mr-1" />}
              I'm Available
            </Button>
          )}
        </div>
      )}

      {/* Status badge above score */}
      {isCompleted && (
        <div className="text-center">
          <span className="text-[11px] font-bold text-green-400">{statusLabel}</span>
        </div>
      )}

      {/* Players row */}
      <div className="flex items-center px-4 py-3">
        {/* Player 1 - Left */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Avatar className="h-[50px] w-[50px] shrink-0 border border-black">
            <AvatarImage src={player1?.profiles.avatar_url ?? undefined} />
            <AvatarFallback className="bg-muted font-display text-lg">
              {player1?.profiles.username?.charAt(0).toUpperCase() ?? '?'}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-display font-bold text-base text-white truncate">
                {player1?.profiles.username ?? 'TBD'}
              </p>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center bg-[#076BDD]/30 text-[#076BDD] border border-[#076BDD]/40 rounded text-[10px] font-bold px-1 py-px shrink-0">H</span>
                </TooltipTrigger>
                <TooltipContent>Host — you create the game lobby</TooltipContent>
              </Tooltip>
            </div>
            {canSeeIgn && player1?.in_game_username && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1 mt-1 bg-[#076BDD]/20 text-[#00B4D8] border border-[#076BDD]/40 rounded px-2 py-1 text-sm font-body font-semibold truncate max-w-full">
                    <Gamepad2 className="h-4 w-4 shrink-0" />
                    {player1.in_game_username}
                  </span>
                </TooltipTrigger>
                <TooltipContent>In-Game Name — use this to find your opponent</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>

        {/* Score / VS center */}
        <div className="flex flex-col items-center px-6 shrink-0">
          {match.player1_score !== null && match.player2_score !== null ? (
            <div className="font-display text-3xl font-bold text-white">
              <span className={match.winner_id === match.player1_id ? 'text-[#076BDD]' : ''}>{match.player1_score}</span>
              <span className="text-white/40 mx-1">-</span>
              <span className={match.winner_id === match.player2_id ? 'text-[#076BDD]' : ''}>{match.player2_score}</span>
            </div>
          ) : (
            <Swords className="h-8 w-8 text-white/40" />
          )}
        </div>

        {/* Player 2 - Right */}
        <div className="flex items-center gap-3 flex-1 min-w-0 justify-end">
          <div className="min-w-0 text-right">
            <div className="flex items-center justify-end gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center bg-[#DC2626]/30 text-[#DC2626] border border-[#DC2626]/40 rounded text-[10px] font-bold px-1 py-px shrink-0">J</span>
                </TooltipTrigger>
                <TooltipContent>Joiner — you join the host's lobby</TooltipContent>
              </Tooltip>
              <p className="font-display font-bold text-base text-white truncate">
                {player2?.profiles.username ?? 'TBA'}
              </p>
            </div>
            {canSeeIgn && player2?.in_game_username && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1 mt-1 bg-[#076BDD]/20 text-[#00B4D8] border border-[#076BDD]/40 rounded px-2 py-1 text-sm font-body font-semibold truncate max-w-full ml-auto">
                    <Gamepad2 className="h-4 w-4 shrink-0" />
                    {player2.in_game_username}
                  </span>
                </TooltipTrigger>
                <TooltipContent>In-Game Name — use this to find your opponent</TooltipContent>
              </Tooltip>
            )}
          </div>
          <Avatar className="h-[50px] w-[50px] shrink-0 border border-black">
            <AvatarImage src={player2?.profiles.avatar_url ?? undefined} />
            <AvatarFallback className="bg-muted font-display text-lg">
              {player2?.profiles.username?.charAt(0).toUpperCase() ?? '?'}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      {/* Proof, History, Actions - collapsible section */}
      <div className="px-4 pb-3">
        {/* Proof Image */}
        {match.proof_image_url && (canViewProof || match.proof_reason || match.proof_note) && (
          <div className="mt-2 pt-2 border-t border-white/10 space-y-3">
            {canViewProof && (
              <ProofLink value={match.proof_image_url} label="View Result Proof" />
            )}
            {(match.proof_reason || match.proof_note) && (
              <div className="rounded-md border border-white/10 bg-black/30 p-3 space-y-2">
                {match.proof_reason && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-white/60">Reason:</span>
                    <Badge variant="secondary" className="capitalize">
                      {match.proof_reason.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                )}
                {match.proof_note && (
                  <div className="space-y-1">
                    <p className="text-xs text-white/60">Note</p>
                    <p className="text-sm text-white whitespace-pre-wrap break-words">{match.proof_note}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Upload History */}
        {uploadHistory.length > 0 && (
          <div className="mt-2 pt-2 border-t border-white/10">
            <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full justify-between text-white/60 hover:text-white">
                  <span className="flex items-center gap-2">
                    <History className="h-4 w-4" />
                    Upload History ({uploadHistory.length})
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 space-y-2">
                {uploadHistory.map((entry) => (
                  <div key={entry.id} className="rounded-md border border-white/10 bg-black/30 p-3 space-y-1 text-sm">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="capitalize text-[11px]">
                        {(entry.action || '').replace(/_/g, ' ')}
                      </Badge>
                      <span className="text-[11px] text-white/60">
                        {format(new Date(entry.created_at), 'MMM d, h:mm a')}
                      </span>
                    </div>
                    {entry.score && (
                      <p className="text-xs text-white/60">Score: <span className="text-white font-medium">{entry.score}</span></p>
                    )}
                    {(isAdmin || (user && entry.performed_by === user.id)) && (
                      <ProofLink value={entry.proof_image_url} label="View Proof" iconSize="h-3 w-3" textSize="text-xs" />
                    )}
                  </div>
                ))}
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}

        {/* Action buttons row */}
        {isPlayer && (
          <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
            {canUploadProof && (
              <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Proof
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Upload Proof</DialogTitle>
                    <DialogDescription>Upload a screenshot with reason. An admin will review it.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Reason</Label>
                      <Select value={proofReason} onValueChange={setProofReason}>
                        <SelectTrigger><SelectValue placeholder="Select a reason" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="game_created">Game Created</SelectItem>
                          <SelectItem value="game_results">Game Results</SelectItem>
                          <SelectItem value="report_dispute">Report / Dispute</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {proofReason === 'game_results' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Your Score</Label>
                          <Input type="number" min="0" placeholder="0" value={claimedScore.player1} onChange={(e) => setClaimedScore(prev => ({ ...prev, player1: e.target.value }))} />
                        </div>
                        <div className="space-y-2">
                          <Label>Opponent Score</Label>
                          <Input type="number" min="0" placeholder="0" value={claimedScore.player2} onChange={(e) => setClaimedScore(prev => ({ ...prev, player2: e.target.value }))} />
                        </div>
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label>Note</Label>
                      <Textarea placeholder="Add any additional details..." value={proofNote} onChange={(e) => setProofNote(e.target.value)} rows={2} />
                    </div>
                    <div className="space-y-2">
                      <Label>Screenshot</Label>
                      <Input type="file" accept={ALLOWED_PROOF_ACCEPT} onChange={handleFileChange} />
                      <p className="text-[11px] text-white/50">Allowed: JPG, PNG, WebP, HEIC, HEIF • Max 10MB</p>
                      {selectedFile && <p className="text-sm text-white/60">Selected: {selectedFile.name}</p>}
                    </div>
                    <Button onClick={handleUploadProof} disabled={!selectedFile || !proofReason || isUploading} className="w-full" variant="neon">
                      {isUploading ? (<><Loader2 className="h-4 w-4 animate-spin mr-2" />Uploading...</>) : 'Submit Proof'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
            {canClaimNoShow && (
              <Button variant="destructive" size="sm" onClick={handleClaimNoShow} disabled={noShowLoading}>
                {noShowLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserX className="h-4 w-4 mr-2" />}
                No Show
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
