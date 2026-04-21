import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Trophy, Clock, Check, Ban, Gamepad2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface Participant {
  id: string;
  user_id: string;
  seed: number | null;
  disqualified?: boolean;
  in_game_username?: string | null;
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
  scheduled_at: string | null;
}

interface ResolveWinnerInput {
  match: Match;
  winnerId: string;
  player1Score: number;
  player2Score: number;
}

interface DoubleDisqualifyInput {
  match: Match;
  player1Name: string;
  player2Name: string;
}

interface BracketViewProps {
  matches: Match[];
  participants: Participant[];
  matchDurationMinutes?: number;
  isAdmin?: boolean;
  isParticipant?: boolean;
  tournamentStatus?: string;
  adminActionLoading?: boolean;
  onResolveWinner?: (input: ResolveWinnerInput) => void | Promise<void>;
  onDisqualify?: (playerId: string, playerName: string) => void;
  onDoubleDisqualify?: (input: DoubleDisqualifyInput) => void;
}

type WinnersRound = { round: number; matches: Match[] };
type RoundTrack = {
  key: string;
  type: 'round';
  roundIndex: number;
  label: string;
  width: number;
};
type ConnectorTrack = {
  key: string;
  type: 'connector';
  fromRoundIndex: number;
  width: number;
};
type BracketTrack = RoundTrack | ConnectorTrack;
type ConnectorSegment = {
  key: string;
  sourceTopRow: number;
  sourceBottomRow: number;
  targetRow: number;
};

type WinnerDialogState = {
  match: Match;
  winnerId: string;
};

type MeasuredRoundGeometry = {
  left: number;
  right: number;
  center: number;
  matchCenters: Record<number, number>;
};

type MeasuredConnectorGeometry = {
  left: number;
  width: number;
};

type MeasuredBracketLayout = {
  rounds: Record<number, MeasuredRoundGeometry>;
  connectors: Record<string, MeasuredConnectorGeometry>;
  headerCells: Record<string, MeasuredConnectorGeometry>;
};

const PUBLIC_PLAYER_SLOT_HEIGHT = 64;
const ADMIN_PLAYER_SLOT_HEIGHT = 64;
const MATCH_SCHEDULE_HEIGHT = 28;
const PUBLIC_MATCH_ADMIN_FOOTER_HEIGHT = 0;
const ADMIN_MATCH_ADMIN_FOOTER_HEIGHT = 44;
const COLUMN_WIDTH = 420;
const CONNECTOR_WIDTH = 84;
const LABEL_ROW_HEIGHT = 48;
const ROUND_CARD_INSET = 8;
const CONNECTOR_INSET = 28;
const MATCH_REF_PREFIX = 'round';

function getBracketLayout(isAdmin: boolean) {
  const playerSlotHeight = isAdmin ? ADMIN_PLAYER_SLOT_HEIGHT : PUBLIC_PLAYER_SLOT_HEIGHT;
  const adminFooterHeight = isAdmin ? ADMIN_MATCH_ADMIN_FOOTER_HEIGHT : PUBLIC_MATCH_ADMIN_FOOTER_HEIGHT;
  const matchCardInnerHeight = playerSlotHeight * 2;
  const matchNodeHeight = MATCH_SCHEDULE_HEIGHT + matchCardInnerHeight + adminFooterHeight;

  return {
    playerSlotHeight,
    adminFooterHeight,
    matchCardInnerHeight,
    matchNodeHeight,
    matchRowHeight: matchNodeHeight,
  };
}

const scoreSchema = z.object({
  player1Score: z.string().trim().min(1, 'Enter player 1 score').regex(/^\d+$/, 'Scores must be whole numbers').transform(Number),
  player2Score: z.string().trim().min(1, 'Enter player 2 score').regex(/^\d+$/, 'Scores must be whole numbers').transform(Number),
});

function getParticipantUsername(participant?: Participant) {
  return participant?.profiles.username ?? null;
}

function getPlayerLabel(participant: Participant | undefined, playerId: string | null, _slotLabel: 'Player 1' | 'Player 2', includeSlotLabel = false) {
  if (!playerId) return 'BYE';

  const username = getParticipantUsername(participant);
  if (!username) return 'Unknown player';
  return includeSlotLabel ? `${username} (${_slotLabel})` : username;
}

function PlayerSlot({
  participant,
  playerId,
  slotLabel,
  isWinner,
  score,
  actions,
  playerSlotHeight,
  isAdmin = false,
  isParticipant = false,
}: {
  participant?: Participant;
  playerId: string | null;
  slotLabel: 'Player 1' | 'Player 2';
  isWinner: boolean;
  score: number | null;
  actions?: React.ReactNode;
  playerSlotHeight: number;
  isAdmin?: boolean;
  isParticipant?: boolean;
}) {
  const name = getPlayerLabel(participant, playerId, slotLabel);
  const isBye = !playerId;
  const isDQ = participant?.disqualified === true;
  const showIGN = (isParticipant || isAdmin) && !isBye && !!participant?.in_game_username;
  const isHost = slotLabel === 'Player 1';

  const slotGradient = isHost
    ? 'linear-gradient(0deg, rgba(7,107,221,0.3) 0%, rgba(0,0,0,0.3) 100%)'
    : 'linear-gradient(0deg, rgba(220,38,38,0.3) 0%, rgba(0,0,0,0.3) 100%)';
  const slotBorderColor = isHost ? '#076BDD' : '#DC2626';

  return (
    <div
      className={cn(
        'flex items-center px-3 rounded-[8px] border',
        isBye && 'opacity-40',
        isDQ && 'opacity-50',
      )}
      style={{
        height: playerSlotHeight,
        background: slotGradient,
        borderColor: slotBorderColor,
        gap: '10px',
      }}
    >
      {/* H/J badge */}
      {!isBye && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              className="inline-flex items-center justify-center h-6 w-6 rounded text-xs font-bold shrink-0 border"
              style={{
                background: isHost ? 'rgba(7,107,221,0.3)' : 'rgba(220,38,38,0.3)',
                borderColor: isHost ? '#076BDD' : '#DC2626',
                color: 'white',
              }}
            >
              {isHost ? 'H' : 'J'}
            </span>
          </TooltipTrigger>
          <TooltipContent>{isHost ? 'Host — you create the game lobby' : 'Joiner — you join the host\'s lobby'}</TooltipContent>
        </Tooltip>
      )}

      {/* Avatar */}
      {!isBye && (
        <Avatar className="h-10 w-10 shrink-0 border border-black">
          <AvatarImage src={participant?.profiles.avatar_url ?? undefined} />
          <AvatarFallback className="bg-muted text-sm font-display">
            {name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      )}

      {/* Username + IGN */}
      <div className="min-w-0 flex-1">
        <span className={cn(
          'block truncate font-display font-bold text-base text-white',
          isBye && 'italic text-muted-foreground',
          isDQ && 'line-through text-destructive/60',
        )}>
          {name}
        </span>
        {showIGN && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1 mt-0.5 bg-[#076BDD]/20 text-[#00B4D8] border border-[#076BDD]/40 rounded px-2 py-1 text-sm font-body font-semibold truncate max-w-full leading-tight">
                <Gamepad2 className="h-4 w-4 shrink-0" />
                {participant!.in_game_username}
              </span>
            </TooltipTrigger>
            <TooltipContent>In-Game Name — use this to find your opponent</TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* Winner trophy */}
      {isWinner && !isDQ && (
        <Trophy className="h-6 w-6 shrink-0" style={{ color: isHost ? '#076BDD' : '#DC2626' }} />
      )}
      {isDQ && <span className="shrink-0 text-[9px] font-bold text-destructive">DQ</span>}
      {score !== null && (
        <span className={cn(
          'shrink-0 text-sm font-display tabular-nums text-white',
          isWinner && 'text-accent',
        )}>
          {score}
        </span>
      )}
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}

function AdminPlayerActions({
  canPickWinner,
  adminActionLoading,
  isDisqualified,
  onPickWinner,
  onDisqualify,
}: {
  canPickWinner: boolean;
  adminActionLoading: boolean;
  isDisqualified?: boolean;
  onPickWinner: () => void;
  onDisqualify: () => void;
}) {
  return (
    <TooltipProvider delayDuration={120}>
      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-6 w-6 rounded-sm border-border/60 bg-background/40"
              disabled={!canPickWinner || adminActionLoading || isDisqualified}
              onClick={onPickWinner}
              aria-label="Mark as winner"
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Mark as winner</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="h-6 w-6 rounded-sm"
              disabled={adminActionLoading || isDisqualified}
              onClick={onDisqualify}
              aria-label="Disqualify player"
            >
              <Ban className="h-3.5 w-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Disqualify player</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}

function MatchNode({
  match,
  participants,
  matchDurationMinutes = 30,
  isAdmin = false,
  isParticipant = false,
  tournamentStatus,
  adminActionLoading = false,
  onPickWinner,
  onDisqualify,
  onDoubleDisqualify,
}: {
  match: Match;
  participants: Participant[];
  matchDurationMinutes?: number;
  isAdmin?: boolean;
  isParticipant?: boolean;
  tournamentStatus?: string;
  adminActionLoading?: boolean;
  onPickWinner?: (match: Match, winnerId: string) => void;
  onDisqualify?: (playerId: string, playerName: string) => void;
  onDoubleDisqualify?: (input: DoubleDisqualifyInput) => void;
}) {
  const player1 = participants.find(p => p.user_id === match.player1_id);
  const player2 = participants.find(p => p.user_id === match.player2_id);
  const layout = getBracketLayout(isAdmin);

  const isCompleted = match.status === 'completed' || match.status === 'approved';
  const borderClass = isCompleted
    ? 'border-primary/40'
    : match.status === 'pending_review'
      ? 'border-warning/40'
      : 'border-border';

  const player1Name = player1?.profiles.display_name ?? player1?.profiles.username ?? 'Player 1';
  const player2Name = player2?.profiles.display_name ?? player2?.profiles.username ?? 'Player 2';
  const canAdminAct = isAdmin && tournamentStatus === 'started' && !isCompleted;
  const canPickWinner = canAdminAct && !!match.player1_id && !!match.player2_id;
  const canDoubleDisqualify = canAdminAct && !!match.player1_id && !!match.player2_id;

  return (
    <div style={{ height: layout.matchNodeHeight }}>
      {/* Schedule */}
      <div
        className="px-3 py-1 text-[11px] text-white/60 font-body"
        style={{ height: MATCH_SCHEDULE_HEIGHT }}
      >
        {match.scheduled_at ? (
          <div className="flex items-center gap-1.5 leading-none">
            <Clock className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {format(new Date(match.scheduled_at), 'h:mm a')}
              {' – '}
              {format(new Date(new Date(match.scheduled_at).getTime() + matchDurationMinutes * 60 * 1000), 'h:mm a')}
            </span>
          </div>
        ) : (
          <span className="block">&nbsp;</span>
        )}
      </div>
      {/* Player slots */}
      <div className="flex flex-col gap-1" style={{ height: layout.matchCardInnerHeight }}>
        <PlayerSlot
          participant={player1}
          playerId={match.player1_id}
          slotLabel="Player 1"
          isWinner={match.winner_id !== null && match.winner_id === match.player1_id}
          score={match.player1_score}
          playerSlotHeight={layout.playerSlotHeight}
          isAdmin={isAdmin}
          isParticipant={isParticipant}
          actions={canAdminAct && match.player1_id ? (
            <AdminPlayerActions
              canPickWinner={canPickWinner}
              adminActionLoading={adminActionLoading}
              isDisqualified={player1?.disqualified}
              onPickWinner={() => onPickWinner?.(match, match.player1_id!)}
              onDisqualify={() => onDisqualify?.(match.player1_id!, player1Name)}
            />
          ) : undefined}
        />
        <PlayerSlot
          participant={player2}
          playerId={match.player2_id}
          slotLabel="Player 2"
          isWinner={match.winner_id !== null && match.winner_id === match.player2_id}
          score={match.player2_score}
          playerSlotHeight={layout.playerSlotHeight}
          isAdmin={isAdmin}
          isParticipant={isParticipant}
          actions={canAdminAct && match.player2_id ? (
            <AdminPlayerActions
              canPickWinner={canPickWinner}
              adminActionLoading={adminActionLoading}
              isDisqualified={player2?.disqualified}
              onPickWinner={() => onPickWinner?.(match, match.player2_id!)}
              onDisqualify={() => onDisqualify?.(match.player2_id!, player2Name)}
            />
          ) : undefined}
        />
      </div>
      {/* Admin footer */}
      {isAdmin && canAdminAct && (
        <div className="px-2 py-1" style={{ height: layout.adminFooterHeight }}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 w-full justify-center text-[10px]"
            disabled={!canDoubleDisqualify || adminActionLoading}
            onClick={() => onDoubleDisqualify?.({ match, player1Name, player2Name })}
          >
            Double DQ / No winner
          </Button>
        </div>
      )}
    </div>
  );
}

function getRoundLabel(roundIndex: number, totalRounds: number) {
  const fromEnd = totalRounds - roundIndex - 1;
  if (fromEnd === 0) return 'Finals';
  if (fromEnd === 1) return 'Semi Finals';
  if (fromEnd === 2) return 'Quarter Finals';
  return `Round ${roundIndex + 1}`;
}

function getSortedRoundMatches(matches: Match[]) {
  const winnersMatches = matches.filter(match => match.round > 0 && match.round < 900);
  const grouped = new Map<number, Match[]>();

  winnersMatches.forEach((match) => {
    const roundMatches = grouped.get(match.round) ?? [];
    roundMatches.push(match);
    grouped.set(match.round, roundMatches);
  });

  return Array.from(grouped.entries())
    .sort(([roundA], [roundB]) => roundA - roundB)
    .map(([round, roundMatches]) => ({
      round,
      matches: roundMatches.slice().sort((a, b) => (a.match_number ?? Number.MAX_SAFE_INTEGER) - (b.match_number ?? Number.MAX_SAFE_INTEGER)),
    }));
}

function getMatchGridRow(roundIndex: number, matchIndex: number) {
  const step = 2 ** roundIndex;
  return (2 * matchIndex + 1) * step;
}

function computeGridRows(rounds: WinnersRound[]) {
  return rounds.reduce((maxRows, round, roundIndex) => {
    const lastRow = round.matches.length > 0 ? getMatchGridRow(roundIndex, round.matches.length - 1) : 1;
    return Math.max(maxRows, lastRow);
  }, 1);
}

function getTrackTemplate(tracks: BracketTrack[]) {
  return tracks.map((track) => track.type === 'round' ? 'minmax(200px, 1fr)' : `${track.width}px`).join(' ');
}

function buildBracketTracks(winnersRounds: WinnersRound[], hasGrandFinals: boolean): BracketTrack[] {
  const tracks: BracketTrack[] = [];

  winnersRounds.forEach((round, roundIndex) => {
    tracks.push({
      key: `round-${round.round}`,
      type: 'round',
      roundIndex,
      label: getRoundLabel(roundIndex, winnersRounds.length),
      width: COLUMN_WIDTH,
    });

    if (roundIndex < winnersRounds.length - 1 || hasGrandFinals) {
      tracks.push({
        key: `connector-${round.round}`,
        type: 'connector',
        fromRoundIndex: roundIndex,
        width: CONNECTOR_WIDTH,
      });
    }
  });

  if (hasGrandFinals) {
    tracks.push({
      key: 'grand-finals',
      type: 'round',
      roundIndex: winnersRounds.length,
      label: 'Grand Finals',
      width: COLUMN_WIDTH,
    });
  }

  return tracks;
}

function buildConnectorSegments(roundIndex: number, currentCount: number, nextCount: number): ConnectorSegment[] {
  const connectorCount = Math.min(Math.ceil(currentCount / 2), nextCount);

  return Array.from({ length: connectorCount }, (_, connectorIndex) => {
    const sourceTopRow = getMatchGridRow(roundIndex, connectorIndex * 2);
    const sourceBottomRow = getMatchGridRow(roundIndex, connectorIndex * 2 + 1);
    const targetRow = getMatchGridRow(roundIndex + 1, connectorIndex);

    return {
      key: `${roundIndex}-${connectorIndex}`,
      sourceTopRow,
      sourceBottomRow: Math.max(sourceBottomRow, sourceTopRow),
      targetRow,
    };
  });
}

function getRowCenter(row: number, matchRowHeight: number) {
  return (row - 0.5) * matchRowHeight;
}

function getFallbackRoundGeometry(roundIndex: number, totalRows: number, matchRowHeight: number, matchCount: number): MeasuredRoundGeometry {
  const left = ROUND_CARD_INSET;
  const right = COLUMN_WIDTH - ROUND_CARD_INSET;
  const matchCenters = Object.fromEntries(
    Array.from({ length: matchCount }, (_, matchIndex) => [
      matchIndex,
      getRowCenter(getMatchGridRow(roundIndex, matchIndex), matchRowHeight),
    ]),
  );

  return {
    left,
    right,
    center: (left + right) / 2,
    matchCenters,
  };
}

function getHeaderLabelLeft(
  headerCell: MeasuredConnectorGeometry | undefined,
  roundGeometry: MeasuredRoundGeometry | undefined,
) {
  if (!headerCell || !roundGeometry) return null;
  return roundGeometry.center - headerCell.left;
}

function isSameMeasuredLayout(a: MeasuredBracketLayout | null, b: MeasuredBracketLayout) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function roundTrackGridStyle(totalRows: number, matchRowHeight: number) {
  return {
    gridTemplateRows: `repeat(${totalRows}, ${matchRowHeight}px)`,
  };
}

function RoundTrackColumn({
  roundIndex,
  round,
  participants,
  matchDurationMinutes,
  totalRows,
  isAdmin,
  isParticipant,
  tournamentStatus,
  adminActionLoading,
  onPickWinner,
  onDisqualify,
  onDoubleDisqualify,
  registerMatchRef,
}: {
  roundIndex: number;
  round: WinnersRound;
  participants: Participant[];
  matchDurationMinutes: number;
  totalRows: number;
  isAdmin?: boolean;
  isParticipant?: boolean;
  tournamentStatus?: string;
  adminActionLoading?: boolean;
  onPickWinner?: (match: Match, winnerId: string) => void;
  onDisqualify?: (playerId: string, playerName: string) => void;
  onDoubleDisqualify?: (input: DoubleDisqualifyInput) => void;
  registerMatchRef: (roundIndex: number, matchKey: string) => (node: HTMLDivElement | null) => void;
}) {
  const layout = getBracketLayout(!!isAdmin);

  return (
    <div
      className="grid relative"
      style={roundTrackGridStyle(totalRows, layout.matchRowHeight)}
    >
      {round.matches.map((match, matchIndex) => (
        <div
          key={match.id}
          ref={registerMatchRef(roundIndex, match.id)}
          className="px-2 self-center"
          style={{ gridRow: `${getMatchGridRow(roundIndex, matchIndex)} / span 1` }}
        >
          <MatchNode
            match={match}
            participants={participants}
            matchDurationMinutes={matchDurationMinutes}
            isAdmin={isAdmin}
            isParticipant={isParticipant}
            tournamentStatus={tournamentStatus}
            adminActionLoading={adminActionLoading}
            onPickWinner={onPickWinner}
            onDisqualify={onDisqualify}
            onDoubleDisqualify={onDoubleDisqualify}
          />
        </div>
      ))}
    </div>
  );
}

function ConnectorTrackColumn({
  connectorKey,
  fromRoundIndex,
  segments,
  totalRows,
  matchRowHeight,
  layout,
  registerConnectorRef,
}: {
  connectorKey: string;
  fromRoundIndex: number;
  segments: ConnectorSegment[];
  totalRows: number;
  matchRowHeight: number;
  layout: MeasuredBracketLayout | null;
  registerConnectorRef: (key: string) => (node: HTMLDivElement | null) => void;
}) {
  const connectorGeometry = layout?.connectors[connectorKey];
  const sourceRound = layout?.rounds[fromRoundIndex];
  const targetRound = layout?.rounds[fromRoundIndex + 1];

  return (
    <div
      ref={registerConnectorRef(connectorKey)}
      className="relative"
      style={{
        width: CONNECTOR_WIDTH,
        minWidth: CONNECTOR_WIDTH,
        height: totalRows * matchRowHeight,
      }}
    >
      {segments.map((segment, connectorIndex) => {
        const fallbackTopY = getRowCenter(segment.sourceTopRow, matchRowHeight);
        const fallbackBottomY = getRowCenter(segment.sourceBottomRow, matchRowHeight);
        const fallbackTargetY = getRowCenter(segment.targetRow, matchRowHeight);
        const topY = sourceRound?.matchCenters[connectorIndex * 2] ?? fallbackTopY;
        const bottomY = sourceRound?.matchCenters[connectorIndex * 2 + 1] ?? fallbackBottomY;
        const targetY = targetRound?.matchCenters[connectorIndex] ?? fallbackTargetY;
        const trunkHeight = Math.max(bottomY - topY, 1);

        const fallbackSourceX = COLUMN_WIDTH - ROUND_CARD_INSET - (connectorGeometry?.left ?? 0);
        const fallbackTargetX = CONNECTOR_WIDTH;
        const sourceX = connectorGeometry && sourceRound
          ? Math.max(0, Math.min(connectorGeometry.width, sourceRound.right - connectorGeometry.left))
          : fallbackSourceX;
        const targetX = connectorGeometry && targetRound
          ? Math.max(0, Math.min(connectorGeometry.width, targetRound.left - connectorGeometry.left))
          : fallbackTargetX;
        const trunkX = sourceX < targetX ? (sourceX + targetX) / 2 : Math.min(connectorGeometry?.width ?? CONNECTOR_WIDTH, sourceX + CONNECTOR_INSET);

        return (
          <div key={segment.key} className="absolute inset-x-0" style={{ top: 0, bottom: 0 }}>
            {/* Source top horizontal line */}
            <div
              className="absolute bg-[#076BDD]/50"
              style={{
                left: sourceX,
                width: Math.max(trunkX - sourceX, 1),
                top: topY - 1,
                height: 2,
              }}
            />
            {/* Source bottom horizontal line */}
            <div
              className="absolute bg-[#076BDD]/50"
              style={{
                left: sourceX,
                width: Math.max(trunkX - sourceX, 1),
                top: bottomY - 1,
                height: 2,
              }}
            />
            {/* Vertical trunk */}
            <div
              className="absolute bg-[#076BDD]/50"
              style={{
                left: trunkX - 1,
                top: topY,
                width: 2,
                height: trunkHeight,
              }}
            />
            {/* Target horizontal line */}
            <div
              className="absolute bg-[#076BDD]/50"
              style={{
                left: Math.min(trunkX, targetX),
                width: Math.max(Math.abs(targetX - trunkX), 1),
                top: targetY - 1,
                height: 2,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

function GrandFinalConnector({
  connectorKey,
  totalRows,
  matchRowHeight,
  totalRounds,
  layout,
  registerConnectorRef,
}: {
  connectorKey: string;
  totalRows: number;
  matchRowHeight: number;
  totalRounds: number;
  layout: MeasuredBracketLayout | null;
  registerConnectorRef: (key: string) => (node: HTMLDivElement | null) => void;
}) {
  const connectorGeometry = layout?.connectors[connectorKey];
  const sourceRound = layout?.rounds[totalRounds - 1];
  const targetRound = layout?.rounds[totalRounds];
  const fallbackCenterY = getRowCenter(Math.max(1, 2 ** (Math.max(0, Math.log2(totalRows) | 0))), matchRowHeight);
  const centerY = targetRound?.matchCenters[0] ?? sourceRound?.matchCenters[0] ?? fallbackCenterY;
  const sourceX = connectorGeometry && sourceRound
    ? Math.max(0, Math.min(connectorGeometry.width, sourceRound.right - connectorGeometry.left))
    : COLUMN_WIDTH - ROUND_CARD_INSET;
  const targetX = connectorGeometry && targetRound
    ? Math.max(0, Math.min(connectorGeometry.width, targetRound.left - connectorGeometry.left))
    : CONNECTOR_WIDTH;

  return (
    <div
      ref={registerConnectorRef(connectorKey)}
      className="relative"
      style={{
        width: CONNECTOR_WIDTH,
        minWidth: CONNECTOR_WIDTH,
        height: totalRows * matchRowHeight,
      }}
    >
      <div
        className="absolute bg-[#076BDD]/50"
        style={{
          left: Math.min(sourceX, targetX),
          width: Math.max(Math.abs(targetX - sourceX), 1),
          top: centerY - 1,
          height: 2,
        }}
      />
    </div>
  );
}

export function BracketView({
  matches,
  participants,
  matchDurationMinutes = 30,
  isAdmin = false,
  isParticipant = false,
  tournamentStatus,
  adminActionLoading = false,
  onResolveWinner,
  onDisqualify,
  onDoubleDisqualify,
}: BracketViewProps) {
  const winnersRounds = useMemo(() => getSortedRoundMatches(matches), [matches]);
  const grandFinals = useMemo(
    () => matches
      .filter(m => m.round >= 900)
      .slice()
      .sort((a, b) => (a.match_number ?? Number.MAX_SAFE_INTEGER) - (b.match_number ?? Number.MAX_SAFE_INTEGER)),
    [matches],
  );

  const [winnerDialog, setWinnerDialog] = useState<WinnerDialogState | null>(null);
  const [player1Score, setPlayer1Score] = useState('');
  const [player2Score, setPlayer2Score] = useState('');
  const [scoreError, setScoreError] = useState<string | null>(null);
  const [measuredLayout, setMeasuredLayout] = useState<MeasuredBracketLayout | null>(null);

  const layoutRootRef = useRef<HTMLDivElement | null>(null);
  const bodyGridRef = useRef<HTMLDivElement | null>(null);
  const headerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const matchRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const connectorRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const hasGrandFinals = grandFinals.length > 0;
  const totalRows = useMemo(() => computeGridRows(winnersRounds), [winnersRounds]);
  const layout = useMemo(() => getBracketLayout(isAdmin), [isAdmin]);
  const tracks = useMemo(() => buildBracketTracks(winnersRounds, hasGrandFinals), [winnersRounds, hasGrandFinals]);
  const gridTemplateColumns = useMemo(() => getTrackTemplate(tracks), [tracks]);

  const registerHeaderRef = useCallback((key: string) => (node: HTMLDivElement | null) => {
    headerRefs.current[key] = node;
  }, []);

  const registerMatchRef = useCallback((roundIndex: number, matchKey: string) => (node: HTMLDivElement | null) => {
    matchRefs.current[`${MATCH_REF_PREFIX}-${roundIndex}-${matchKey}`] = node;
  }, []);

  const registerConnectorRef = useCallback((key: string) => (node: HTMLDivElement | null) => {
    connectorRefs.current[key] = node;
  }, []);

  const measureLayout = useCallback(() => {
    const rootElement = layoutRootRef.current;
    const bodyElement = bodyGridRef.current;
    if (!rootElement || !bodyElement) return;

    const rootRect = rootElement.getBoundingClientRect();
    const bodyRect = bodyElement.getBoundingClientRect();
    const nextLayout: MeasuredBracketLayout = {
      rounds: {},
      connectors: {},
      headerCells: {},
    };

    tracks.forEach((track) => {
      const headerNode = headerRefs.current[track.key];
      if (headerNode) {
        const rect = headerNode.getBoundingClientRect();
        nextLayout.headerCells[track.key] = {
          left: rect.left - rootRect.left,
          width: rect.width,
        };
      }

      if (track.type === 'connector') {
        const connectorNode = connectorRefs.current[track.key];
        if (connectorNode) {
          const rect = connectorNode.getBoundingClientRect();
          nextLayout.connectors[track.key] = {
            left: rect.left - rootRect.left,
            width: rect.width,
          };
        }
      }
    });

    const totalRoundCount = winnersRounds.length + (hasGrandFinals ? 1 : 0);
    for (let roundIndex = 0; roundIndex < totalRoundCount; roundIndex += 1) {
      const roundMatches = roundIndex < winnersRounds.length ? winnersRounds[roundIndex].matches : grandFinals;
      const rects = roundMatches
        .map((match, matchIndex) => {
          const node = matchRefs.current[`${MATCH_REF_PREFIX}-${roundIndex}-${match.id}`];
          if (!node) return null;
          const rect = node.getBoundingClientRect();
          return {
            matchIndex,
            left: rect.left - rootRect.left,
            right: rect.right - rootRect.left,
            centerY: rect.top - bodyRect.top + MATCH_SCHEDULE_HEIGHT + (rect.height - MATCH_SCHEDULE_HEIGHT - (isAdmin ? ADMIN_MATCH_ADMIN_FOOTER_HEIGHT : PUBLIC_MATCH_ADMIN_FOOTER_HEIGHT)) / 2,
          };
        })
        .filter((value): value is { matchIndex: number; left: number; right: number; centerY: number } => value !== null);

      if (rects.length > 0) {
        nextLayout.rounds[roundIndex] = {
          left: Math.min(...rects.map((rect) => rect.left)),
          right: Math.max(...rects.map((rect) => rect.right)),
          center: rects.reduce((sum, rect) => sum + (rect.left + rect.right) / 2, 0) / rects.length,
          matchCenters: Object.fromEntries(rects.map((rect) => [rect.matchIndex, rect.centerY])),
        };
      }
    }

    setMeasuredLayout((previous) => (isSameMeasuredLayout(previous, nextLayout) ? previous : nextLayout));
  }, [grandFinals, hasGrandFinals, tracks, winnersRounds]);

  useLayoutEffect(() => {
    measureLayout();

    const observer = new ResizeObserver(() => {
      measureLayout();
    });

    if (layoutRootRef.current) observer.observe(layoutRootRef.current);
    if (bodyGridRef.current) observer.observe(bodyGridRef.current);
    Object.values(headerRefs.current).forEach((node) => node && observer.observe(node));
    Object.values(matchRefs.current).forEach((node) => node && observer.observe(node));
    Object.values(connectorRefs.current).forEach((node) => node && observer.observe(node));

    window.addEventListener('resize', measureLayout);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measureLayout);
    };
  }, [measureLayout]);

  const openWinnerDialog = (match: Match, winnerId: string) => {
    setWinnerDialog({ match, winnerId });
    setPlayer1Score(match.player1_score?.toString() ?? '');
    setPlayer2Score(match.player2_score?.toString() ?? '');
    setScoreError(null);
  };

  const closeWinnerDialog = (open: boolean) => {
    if (!open) {
      setWinnerDialog(null);
      setScoreError(null);
    }
  };

  const handleConfirmWinner = async () => {
    if (!winnerDialog) return;

    const parsed = scoreSchema.safeParse({ player1Score, player2Score });
    if (!parsed.success) {
      setScoreError(parsed.error.issues[0]?.message ?? 'Enter valid scores');
      return;
    }

    const { player1Score: nextPlayer1Score, player2Score: nextPlayer2Score } = parsed.data;
    const selectedWinnerIsPlayer1 = winnerDialog.winnerId === winnerDialog.match.player1_id;
    const selectedWinnerIsPlayer2 = winnerDialog.winnerId === winnerDialog.match.player2_id;

    if (!selectedWinnerIsPlayer1 && !selectedWinnerIsPlayer2) {
      setScoreError('Selected winner must be one of the match players');
      return;
    }

    if (selectedWinnerIsPlayer1 && nextPlayer1Score <= nextPlayer2Score) {
      setScoreError('Winner score must be higher than the opponent score');
      return;
    }

    if (selectedWinnerIsPlayer2 && nextPlayer2Score <= nextPlayer1Score) {
      setScoreError('Winner score must be higher than the opponent score');
      return;
    }

    await onResolveWinner?.({
      match: winnerDialog.match,
      winnerId: winnerDialog.winnerId,
      player1Score: nextPlayer1Score,
      player2Score: nextPlayer2Score,
    });

    setWinnerDialog(null);
    setScoreError(null);
  };

  if (winnersRounds.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>Bracket will appear once the tournament starts.</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto pb-4 w-full">
        <div ref={layoutRootRef} className="w-full" style={{ minWidth: 'max-content' }}>
          <div
            className="mb-4 grid items-end"
            style={{
              gridTemplateColumns,
              minHeight: LABEL_ROW_HEIGHT,
            }}
          >
            {tracks.map((track) => (
              track.type === 'round' ? (
                <div
                  key={track.key}
                  ref={registerHeaderRef(track.key)}
                  className="relative px-2 text-center"
                  style={{ height: LABEL_ROW_HEIGHT }}
                >
                  <span
                    className="absolute top-1/2 -translate-y-1/2 font-display font-bold text-2xl text-white whitespace-nowrap"
                    style={{
                      left: getHeaderLabelLeft(
                        measuredLayout?.headerCells[track.key],
                        measuredLayout?.rounds[track.roundIndex] ?? getFallbackRoundGeometry(
                          track.roundIndex,
                          totalRows,
                          layout.matchRowHeight,
                          track.roundIndex < winnersRounds.length ? winnersRounds[track.roundIndex].matches.length : grandFinals.length,
                        ),
                      ) ?? '50%',
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    {track.label}
                  </span>
                </div>
              ) : (
                <div key={track.key} aria-hidden="true" />
              )
            ))}
          </div>

          <div ref={bodyGridRef} className="grid min-w-max w-full items-start" style={{ gridTemplateColumns }}>
            {tracks.map((track) => {
              if (track.type === 'round') {
                if (track.roundIndex < winnersRounds.length) {
                  return (
                    <RoundTrackColumn
                      key={track.key}
                      roundIndex={track.roundIndex}
                      round={winnersRounds[track.roundIndex]}
                      participants={participants}
                      matchDurationMinutes={matchDurationMinutes}
                      totalRows={totalRows}
                      isAdmin={isAdmin}
                      isParticipant={isParticipant}
                      tournamentStatus={tournamentStatus}
                      adminActionLoading={adminActionLoading}
                      onPickWinner={openWinnerDialog}
                      onDisqualify={onDisqualify}
                      onDoubleDisqualify={onDoubleDisqualify}
                      registerMatchRef={registerMatchRef}
                    />
                  );
                }

                return (
                  <div
                    key={track.key}
                    className="grid relative"
                    style={roundTrackGridStyle(totalRows, layout.matchRowHeight)}
                  >
                    {grandFinals.map((match, matchIndex) => (
                      <div
                        key={match.id}
                        ref={registerMatchRef(track.roundIndex, match.id)}
                        className="px-2 self-center"
                        style={{ gridRow: `${getMatchGridRow(winnersRounds.length, matchIndex)} / span 1` }}
                      >
                        <MatchNode
                          match={match}
                          participants={participants}
                          matchDurationMinutes={matchDurationMinutes}
                          isAdmin={isAdmin}
                          isParticipant={isParticipant}
                          tournamentStatus={tournamentStatus}
                          adminActionLoading={adminActionLoading}
                          onPickWinner={openWinnerDialog}
                          onDisqualify={onDisqualify}
                          onDoubleDisqualify={onDoubleDisqualify}
                        />
                      </div>
                    ))}
                  </div>
                );
              }

              const nextRound = winnersRounds[track.fromRoundIndex + 1];
              if (nextRound) {
                return (
                  <ConnectorTrackColumn
                    key={track.key}
                    connectorKey={track.key}
                    fromRoundIndex={track.fromRoundIndex}
                    totalRows={totalRows}
                    matchRowHeight={layout.matchRowHeight}
                    layout={measuredLayout}
                    registerConnectorRef={registerConnectorRef}
                    segments={buildConnectorSegments(
                      track.fromRoundIndex,
                      winnersRounds[track.fromRoundIndex].matches.length,
                      nextRound.matches.length,
                    )}
                  />
                );
              }

              return (
                <GrandFinalConnector
                  key={track.key}
                  connectorKey={track.key}
                  totalRows={totalRows}
                  matchRowHeight={layout.matchRowHeight}
                  totalRounds={winnersRounds.length}
                  layout={measuredLayout}
                  registerConnectorRef={registerConnectorRef}
                />
              );
            })}
          </div>
        </div>
      </div>

      <Dialog open={!!winnerDialog} onOpenChange={closeWinnerDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set match winner</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-md border border-border bg-muted/20 px-3 py-2">
                  <Avatar className="h-8 w-8 border border-border">
                    <AvatarImage src={participants.find((participant) => participant.user_id === winnerDialog?.match.player1_id)?.profiles.avatar_url ?? undefined} />
                    <AvatarFallback className="bg-muted text-xs">
                      {getPlayerLabel(
                        participants.find((participant) => participant.user_id === winnerDialog?.match.player1_id),
                        winnerDialog?.match.player1_id ?? null,
                        'Player 1',
                        true,
                      ).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <Label htmlFor="player1-score" className="text-sm leading-tight">
                    {getPlayerLabel(
                      participants.find((participant) => participant.user_id === winnerDialog?.match.player1_id),
                      winnerDialog?.match.player1_id ?? null,
                      'Player 1',
                      true,
                    )} score
                  </Label>
                </div>
                <Input
                  id="player1-score"
                  inputMode="numeric"
                  value={player1Score}
                  onChange={(event) => setPlayer1Score(event.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-md border border-border bg-muted/20 px-3 py-2">
                  <Avatar className="h-8 w-8 border border-border">
                    <AvatarImage src={participants.find((participant) => participant.user_id === winnerDialog?.match.player2_id)?.profiles.avatar_url ?? undefined} />
                    <AvatarFallback className="bg-muted text-xs">
                      {getPlayerLabel(
                        participants.find((participant) => participant.user_id === winnerDialog?.match.player2_id),
                        winnerDialog?.match.player2_id ?? null,
                        'Player 2',
                        true,
                      ).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <Label htmlFor="player2-score" className="text-sm leading-tight">
                    {getPlayerLabel(
                      participants.find((participant) => participant.user_id === winnerDialog?.match.player2_id),
                      winnerDialog?.match.player2_id ?? null,
                      'Player 2',
                      true,
                    )} score
                  </Label>
                </div>
                <Input
                  id="player2-score"
                  inputMode="numeric"
                  value={player2Score}
                  onChange={(event) => setPlayer2Score(event.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
            {scoreError && <p className="text-sm text-destructive">{scoreError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setWinnerDialog(null)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleConfirmWinner} disabled={adminActionLoading}>
                Confirm winner
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
