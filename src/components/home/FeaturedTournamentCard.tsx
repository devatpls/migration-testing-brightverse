import { Link } from 'react-router-dom';
import { useCountdown } from '@/hooks/useCountdown';
import { PlatformLogo } from '@/components/platform/PlatformLogo';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { format } from 'date-fns';
import gameFc25 from '@/assets/game-fc25.jpg';
import gameFc26 from '@/assets/game-fc26.webp';
import gameTekken from '@/assets/cover-tekken8.webp';
import gameValorant from '@/assets/cover-valorant.webp';
import iconTrophy from '@/assets/icon-trophy.svg';
import iconClock from '@/assets/icon-clock.svg';
import iconUsers from '@/assets/icon-users.svg';
import { BpIcon } from '@/components/BpIcon';

const GAME_IMAGES: Record<string, string> = {
  'EA SPORTS FC™ 25': gameFc25,
  'EA SPORTS FC™ 26': gameFc26,
  'EA SPORTS FC 25': gameFc25,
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

const STATUS_LABELS: Record<string, string> = {
  open: 'Open',
  started: 'Live',
  finalized: 'Completed',
  draft: 'Draft',
  cancelled: 'Cancelled',
  archived: 'Archived',
};

const STATUS_TOOLTIPS: Record<string, string> = {
  open: 'Registration is open — join now!',
  started: 'Tournament is live — matches in progress',
  finalized: 'Tournament has ended',
  draft: 'Tournament is being set up',
  cancelled: 'This tournament was cancelled',
  archived: 'This tournament has been archived',
};

interface Props {
  tournament: any;
  participantCount: number;
  isParticipant?: boolean;
  participantAvatars?: { avatar_url: string | null }[];
  checkedIn?: boolean;
  checkInOpen?: boolean;
}

export function FeaturedTournamentCard({ tournament: t, participantCount, isParticipant = false, participantAvatars = [], checkedIn = false, checkInOpen = false }: Props) {
  const countdown = useCountdown(t.start_date ?? null);
  const coverImg = t.cover_crops?.card || t.cover_image_url || getGameImage(t.game);
  const totalPrizeBP = (t.prize_1st_points ?? 0) + (t.prize_2nd_points ?? 0) + (t.prize_3rd_points ?? 0);
  const totalPrizeAED = (t.prize_1st_aed ?? 0) + (t.prize_2nd_aed ?? 0) + (t.prize_3rd_aed ?? 0);
  const maxSlots = t.max_participants ?? 64;
  const slotsAvailable = maxSlots - participantCount;
  const fillPct = Math.min(100, (participantCount / maxSlots) * 100);

  const isCompleted = ['finalized', 'cancelled', 'archived'].includes(t.status);
  const isLive = t.status === 'started';

  const accent = isCompleted ? '#4A4A4A' : isLive ? '#076BDD' : '#FF0000';
  const textMuted = isCompleted ? '#9D9D9D' : '#FFFFFF';

  const feeContent = (() => {
    const parts: React.ReactNode[] = [];
    if (t.entry_fee_points > 0) parts.push(<span key="bp" className="inline-flex items-center gap-0.5"><BpIcon size={12} />{t.entry_fee_points}</span>);
    if (t.entry_fee_aed > 0) parts.push(<span key="aed">{t.entry_fee_aed} AED</span>);
    if (parts.length === 0) return <span>FREE</span>;
    return parts.reduce<React.ReactNode[]>((acc, part, i) => {
      if (i > 0) acc.push(<span key={`sep-${i}`}> + </span>);
      acc.push(part);
      return acc;
    }, []);
  })();

  const prizeContent = (() => {
    const parts: React.ReactNode[] = [];
    if (totalPrizeBP > 0) parts.push(<span key="bp" className="inline-flex items-center gap-0.5"><BpIcon size={12} />{totalPrizeBP}</span>);
    if (totalPrizeAED > 0) parts.push(<span key="aed">{totalPrizeAED} AED</span>);
    if (parts.length === 0) return <span>Glory Only</span>;
    return parts.reduce<React.ReactNode[]>((acc, part, i) => {
      if (i > 0) acc.push(<span key={`sep-${i}`}> + </span>);
      acc.push(part);
      return acc;
    }, []);
  })();

  const dateStr = t.start_date
    ? format(new Date(t.start_date), "EEE, dd MMM · HH:mm")
    : '';

  const showAvatars = Math.min(4, participantCount);
  const overflow = participantCount > 4 ? participantCount - 4 : 0;

  // Determine what the entry fee row should show
  const canCheckIn = isParticipant && checkInOpen && !checkedIn;
  const isEntryDisabled = isLive && !isParticipant;

  const renderEntryRow = () => {
    if (isCompleted) return null;

    // Participant who can check in: full-width blue button with countdown
    if (canCheckIn) {
      return (
        <div className="flex flex-col items-start mt-auto">
          <div
            className="w-[255px] h-7 flex items-center justify-center rounded-[10px] cursor-pointer"
            style={{
              background: '#076BDD',
              border: '1px solid #076BDD',
              boxShadow: '0px 0px 10px rgba(7, 107, 221, 0.5)',
            }}
          >
            <span className="text-white text-sm font-bold font-body leading-[18px]">
              Check In {countdown.formatted}
            </span>
          </div>
        </div>
      );
    }

    // Participant already checked in
    if (isParticipant && checkedIn) {
      return (
        <div className="flex flex-col items-start mt-auto">
          <span className="w-[128px] text-center text-white text-[10px] font-bold font-body leading-[13px]">ENTRY FEE</span>
          <div
            className="w-[255px] h-7 flex items-center rounded-[10px] overflow-hidden"
            style={{
              background: `linear-gradient(180deg, rgba(102, 102, 102, 0.5) 0%, rgba(0, 0, 0, 0.5) 100%), ${accent}`,
              backgroundBlendMode: 'hard-light, normal',
              border: '1px solid #FFFFFF',
              boxShadow: `0px 0px 10px ${accent}`,
            }}
          >
            <div className="flex-1 h-7 flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white">
              <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
            </div>
            <div className="flex-1 h-7 flex items-center justify-center p-[5px]">
              <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">Checked In ✓</span>
            </div>
          </div>
        </div>
      );
    }

    // Participant joined but check-in not open yet
    if (isParticipant && !checkInOpen) {
      return (
        <div className="flex flex-col items-start mt-auto">
          <span className="w-[128px] text-center text-white text-[10px] font-bold font-body leading-[13px]">ENTRY FEE</span>
          <div
            className="w-[255px] h-7 flex items-center rounded-[10px] overflow-hidden"
            style={{
              background: `linear-gradient(180deg, rgba(102, 102, 102, 0.5) 0%, rgba(0, 0, 0, 0.5) 100%), ${accent}`,
              backgroundBlendMode: 'hard-light, normal',
              border: '1px solid #FFFFFF',
              boxShadow: `0px 0px 10px ${accent}`,
            }}
          >
            <div className="flex-1 h-7 flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white">
              <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
            </div>
            <div className="flex-1 h-7 flex items-center justify-center p-[5px]">
              <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">Joined ✓</span>
            </div>
          </div>
        </div>
      );
    }

    // Default: not joined or live non-participant
    return (
      <div className="flex flex-col items-start mt-auto">
        <span className="w-[128px] text-center text-white text-[10px] font-bold font-body leading-[13px]">ENTRY FEE</span>
        <div
          className="w-[255px] h-7 flex items-center rounded-[10px] overflow-hidden"
          style={{
            background: `linear-gradient(180deg, rgba(102, 102, 102, 0.5) 0%, rgba(0, 0, 0, 0.5) 100%), ${accent}`,
            backgroundBlendMode: 'hard-light, normal',
            border: '1px solid #FFFFFF',
            boxShadow: `0px 0px 10px ${accent}`,
          }}
        >
          <div className="flex-1 h-7 flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white">
            <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-0.5">{feeContent}</span>
          </div>
          <div
            className="flex-1 h-7 flex items-center justify-center p-[5px]"
            style={{ opacity: isEntryDisabled ? 0.4 : 1 }}
          >
            <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">
              {isLive && !isParticipant ? 'Tournament Live' : 'Join'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Link to={`/tournaments/${t.id}`} className="block group">
      <div
        className="relative hover:-translate-y-1 transition-all duration-200"
        style={{
          width: '275px',
          height: '460px',
        }}
        onMouseEnter={(e) => { if (!isCompleted) e.currentTarget.style.filter = `drop-shadow(0px 0px 14px ${accent})`; }}
        onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
      >
        {/* Card shape background */}
        {isCompleted ? (
          <svg width="275" height="460" viewBox="0 0 275 460" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <foreignObject x="-4" y="-4" width="283" height="468">
              <div style={{ backdropFilter: 'blur(2px)', clipPath: 'url(#bgblur_card_grey_clip)', height: '100%', width: '100%' }} />
            </foreignObject>
            <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z" fill="url(#paint0_radial_card_grey)" fillOpacity="0.2" stroke="#4A4A4A" strokeWidth="2"/>
            <defs>
              <clipPath id="bgblur_card_grey_clip" transform="translate(4 4)">
                <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z"/>
              </clipPath>
              <radialGradient id="paint0_radial_card_grey" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(137.5 230) rotate(90) scale(230 137.5)">
                <stop stopColor="#313131"/>
                <stop offset="1"/>
              </radialGradient>
            </defs>
          </svg>
        ) : isLive ? (
          <svg width="275" height="460" viewBox="0 0 275 460" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <foreignObject x="-4" y="-4" width="283" height="468">
              <div style={{ backdropFilter: 'blur(2px)', clipPath: 'url(#bgblur_card_blue_clip)', height: '100%', width: '100%' }} />
            </foreignObject>
            <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z" fill="url(#paint0_radial_card_blue)" fillOpacity="0.2" stroke="url(#paint1_linear_card_blue)" strokeWidth="2"/>
            <defs>
              <clipPath id="bgblur_card_blue_clip" transform="translate(4 4)">
                <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z"/>
              </clipPath>
              <radialGradient id="paint0_radial_card_blue" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(-6.07036e-06 30.5) rotate(72.2481) scale(450.973 450.973)">
                <stop stopColor="#076BDD"/>
                <stop offset="1"/>
              </radialGradient>
              <linearGradient id="paint1_linear_card_blue" x1="137.5" y1="0" x2="137.5" y2="460" gradientUnits="userSpaceOnUse">
                <stop stopColor="#076BDD"/>
                <stop offset="1" stopColor="#4A4A4A"/>
              </linearGradient>
            </defs>
          </svg>
        ) : (
          <svg width="275" height="460" viewBox="0 0 275 460" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <foreignObject x="-4" y="-4" width="283" height="468">
              <div style={{ backdropFilter: 'blur(2px)', clipPath: 'url(#bgblur_card_red_clip)', height: '100%', width: '100%' }} />
            </foreignObject>
            <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z" fill="url(#paint0_radial_card_red)" fillOpacity="0.2" stroke="url(#paint1_linear_card_red)" strokeWidth="2"/>
            <defs>
              <clipPath id="bgblur_card_red_clip" transform="translate(4 4)">
                <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z"/>
              </clipPath>
              <radialGradient id="paint0_radial_card_red" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(-6.07036e-06 30.5) rotate(72.2481) scale(450.973 450.973)">
                <stop stopColor="#FF0000"/>
                <stop offset="1"/>
              </radialGradient>
              <linearGradient id="paint1_linear_card_red" x1="137.5" y1="0" x2="137.5" y2="444" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FF0000"/>
                <stop offset="1" stopColor="#FF0000"/>
              </linearGradient>
            </defs>
          </svg>
        )}

        {/* Prize ribbon (top-left) */}
        <div
          className="absolute top-0 left-0 flex items-center gap-[5px] px-[7px]"
          style={{ width: '148px', height: '33px' }}
        >
          <svg width="148" height="33" viewBox="0 0 148 33" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <path fillRule="evenodd" clipRule="evenodd" d="M0 5C0 2.23858 2.23858 0 5 0H142.579C146.031 0 148.445 3.41522 147.292 6.66924L139.146 29.6692C138.439 31.6656 136.551 33 134.433 33H5C2.23857 33 0 30.7614 0 28V5Z" fill={accent}/>
          </svg>
          <img src={iconTrophy} alt="" className="w-[18px] h-[18px] relative z-10" />
          <span className="text-white text-sm font-bold font-body leading-[18px] relative z-10 inline-flex items-center gap-0.5">{prizeContent}</span>
        </div>

        {/* Countdown (top-right) — hidden for completed */}
        {!isCompleted && (
          <div className="absolute right-[10px] top-[8px] flex items-center gap-[5px]">
            <img src={iconClock} alt="" className="w-[15px] h-[15px]" />
            <span className="text-white text-[13px] font-bold font-body leading-[17px] text-right">
              {countdown.isExpired ? (isLive ? 'LIVE' : 'Starting Soon') : countdown.formatted}
            </span>
          </div>
        )}

        {/* Content area below ribbon */}
        <div className="absolute left-0 top-[48px] w-[275px] bottom-0 flex flex-col rounded-[10px]">
          {/* Main content with padding */}
          <div className="flex-1 p-2.5 flex flex-col gap-2.5">
            {/* Cover image */}
            <div className="w-[255px] h-[165px] relative rounded-[5px] overflow-hidden">
              {isCompleted && <div className="absolute inset-0 bg-black/50 z-10" />}
              <img
                className="w-full h-full object-cover"
                src={coverImg}
                alt={t.game}
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = getGameImage(t.game); }}
              />
              {/* Game + platform badge (bottom-left) */}
              <div
                className="absolute left-[1px] top-[139px] flex items-center gap-[5px] p-[5px] rounded-tr-[5px] z-20"
                style={{
                  background: isCompleted || isLive ? '#020202' : '#700000',
                  border: `1px solid ${isCompleted || isLive ? '#464646' : '#FF0000'}`,
                }}
              >
                <div className="flex items-center py-px">
                  <span className="text-white text-[10px] font-bold font-body leading-[13px] text-right">{t.game}</span>
                </div>
                <div
                  className="flex items-center justify-center px-[5px] py-px rounded-[5px]"
                  style={{ background: isCompleted || isLive ? '#4D4D4D' : '#FF0000' }}
                >
                  <PlatformLogo platform={t.platform} size="sm" />
                </div>
              </div>
              {/* Status badge (top-right of image) */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className="absolute right-[3px] top-[3px] flex items-center justify-center px-[5px] py-px rounded-[5px] z-20"
                    style={{ background: accent }}
                  >
                    <span className="text-white text-sm font-bold font-body leading-[18px] text-right">
                      {STATUS_LABELS[t.status] || t.status}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>{STATUS_TOOLTIPS[t.status] || t.status}</TooltipContent>
              </Tooltip>
            </div>

            {/* Date — bold for live, normal for others */}
            {dateStr && (
              <div className="flex items-end gap-[5px]">
                <span
                  className="text-xs font-body leading-[15px]"
                  style={{ color: textMuted, fontWeight: isLive ? 700 : 400 }}
                >
                  {isLive ? `Match — ${dateStr}` : dateStr}
                </span>
              </div>
            )}

            {/* Title + description */}
            <div className="w-[255px] flex flex-col gap-1 flex-1">
              <div className="w-[255px] text-base font-bold font-body leading-5 truncate" style={{ color: textMuted }}>{t.name}</div>
              <div className="w-[255px] min-h-[28px] text-[11px] font-normal font-body leading-[14px] line-clamp-2" style={{ color: textMuted }}>
                {t.description || '\u00A0'}
              </div>

              {renderEntryRow()}
            </div>

            {/* Player count + progress bar */}
            <div className="w-[255px] flex flex-col gap-[5px]">
              <div className="w-[255px] h-5 relative">
                <img src={iconUsers} alt="" className="w-5 h-5 absolute left-0 top-0" style={{ transform: 'matrix(-1, 0, 0, 1, 0, 0)' }} />
                <span className="absolute left-7 top-[5px] text-white text-[10px] font-bold font-body leading-[13px]">{participantCount} / {maxSlots} Players</span>
              </div>
              <div className="w-[255px] h-1 flex items-start bg-black border border-white/20">
                <div className="h-1 transition-all duration-500" style={{ width: `${fillPct}%`, background: accent }} />
              </div>
            </div>
          </div>

          {/* Footer: avatar stack + slots */}
          <div
            className="w-[275px] h-[50px] flex items-center justify-center p-2.5 gap-[43px]"
            style={{ background: isLive ? 'rgba(0, 0, 0, 0.1)' : 'transparent' }}
          >
            <div className="relative flex items-center" style={{ width: '116px', height: '30px' }}>
              {Array.from({ length: showAvatars }).map((_, i) => {
                const avatar = participantAvatars[i];
                return (
                  <div
                    key={i}
                    className="w-[30px] h-[30px] rounded-full border border-black absolute overflow-hidden"
                    style={{
                      left: `${i * 22}px`,
                      backgroundColor: `hsl(${(i * 70 + 200) % 360} 40% 40%)`,
                    }}
                  >
                    {avatar?.avatar_url && (
                      <img src={avatar.avatar_url} alt="" className="w-full h-full object-cover" />
                    )}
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

            {!isCompleted && (
              <span className="text-white text-sm font-bold font-body leading-[18px] text-right">
                {slotsAvailable > 0 ? `${slotsAvailable} Slots Available` : 'Full'}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
