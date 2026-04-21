import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Users, Ban, Gamepad2 } from 'lucide-react';
import { cn } from '@/lib/utils';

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

interface ParticipantsListProps {
  participants: Participant[];
  isAdmin?: boolean;
  tournamentStarted?: boolean;
  canSeeIgn?: boolean;
  onDisqualify?: (playerId: string, playerName: string) => void;
}

export function ParticipantsList({ participants, isAdmin, tournamentStarted, canSeeIgn = false, onDisqualify }: ParticipantsListProps) {
  if (participants.length === 0) {
    return (
      <div className="py-12 text-center">
        <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">
          No participants yet. Be the first to join!
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-row flex-wrap items-start content-start p-[10px] gap-[15px]" style={{ width: '1120px', maxWidth: '100%' }}>
      {participants.map((participant, index) => {
        const isDQ = (participant as any).disqualified === true;
        const displayName = participant.profiles.display_name ?? participant.profiles.username;
        const showIgn = canSeeIgn && !!participant.in_game_username;
        return (
          <div
            key={participant.id}
            className={cn(
              "flex flex-row justify-between items-center p-[10px] h-[80px] rounded-[10px] border border-[#076BDD] animate-stagger-in",
              isDQ && "opacity-50"
            )}
            style={{
              background: 'linear-gradient(0deg, rgba(7,107,221,0.2) 0%, rgba(0,0,0,0.2) 100%)',
              width: 'calc((100% - 30px) / 3)',
              animationDelay: `${Math.min(index * 80, 700)}ms`,
            }}
          >
            {/* Left: rank + avatar + name */}
            <div className="flex flex-row items-center gap-[10px] min-w-0 flex-1">
              <span className="font-body font-medium text-2xl leading-[31px] text-white shrink-0">
                #{participant.seed ?? index + 1}
              </span>
              <Avatar className={cn("h-[60px] w-[60px] border border-black shrink-0", isDQ && "border-destructive/50")}>
                <AvatarImage src={participant.profiles.avatar_url ?? undefined} />
                <AvatarFallback className="bg-muted text-primary font-display text-xl">
                  {participant.profiles.username?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col items-start min-w-0 flex-1">
                <span className={cn(
                  "font-display font-bold text-[20px] leading-[25px] text-white truncate w-full",
                  isDQ && "line-through text-muted-foreground"
                )}>
                  {participant.profiles.username}
                </span>
                {showIgn && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex items-center gap-1 mt-0.5 bg-[#076BDD]/20 text-[#00B4D8] border border-[#076BDD]/40 rounded px-2 py-1 text-sm font-body font-semibold truncate max-w-full">
                        <Gamepad2 className="h-4 w-4 shrink-0" />
                        {participant.in_game_username}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>In-Game Name — use this to find your opponent</TooltipContent>
                  </Tooltip>
                )}
              </div>
            </div>

            {/* Right: ban button (admin) or DQ indicator */}
            {isAdmin && tournamentStarted && !isDQ && onDisqualify && (
              <Button
                variant="ghost"
                size="sm"
                className="h-10 w-10 p-0 text-destructive hover:text-destructive shrink-0"
                onClick={() => onDisqualify(participant.user_id, displayName)}
                title="Disqualify player"
              >
                <Ban className="h-8 w-8 text-red-500" />
              </Button>
            )}
            {isDQ && (
              <Ban className="h-10 w-10 text-red-500 shrink-0" />
            )}
          </div>
        );
      })}
    </div>
  );
}
