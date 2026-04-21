import { useNavigate, useLocation } from 'react-router-dom';
import logoFC25 from '@/assets/logo-fc25.webp';
import logoFC26 from '@/assets/logo-fc26.png';
import logoTekken8 from '@/assets/logo-tekken8.webp';
import logoValorant from '@/assets/logo-valorant.webp';
import { cn } from '@/lib/utils';

const GAMES = [
  { id: 'EA SPORTS FC™ 25', label: 'FC 25', src: logoFC25 },
  { id: 'EA SPORTS FC™ 26', label: 'FC 26', src: logoFC26 },
  { id: 'Tekken 8', label: 'Tekken 8', src: logoTekken8 },
  { id: 'Valorant 1v1', label: 'Valorant', src: logoValorant },
] as const;

export function GameIconStrip() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const activeGame = location.pathname === '/tournaments' ? params.get('game') : null;

  const handleClick = (gameId: string) => {
    // If already on tournaments with this game, clear filter
    if (activeGame === gameId) {
      navigate('/tournaments');
    } else {
      navigate(`/tournaments?game=${encodeURIComponent(gameId)}`);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2 py-4 px-1.5 h-full bg-card border-r border-border/20">
      {GAMES.map((game) => (
        <button
          key={game.id}
          title={game.label}
          onClick={() => handleClick(game.id)}
          className={cn(
            'w-10 h-10 rounded-lg overflow-hidden border-2 transition-all duration-200',
            'hover:border-primary/60 hover:scale-105',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
            activeGame === game.id ? 'border-primary shadow-neon' : 'border-transparent'
          )}
        >
          <img
            src={game.src}
            alt={game.label}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </button>
      ))}
    </div>
  );
}
