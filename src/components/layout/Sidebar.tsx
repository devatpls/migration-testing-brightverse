import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { LogIn, Shield } from 'lucide-react';
import bvLogoText from '@/assets/bv-logo-text.png';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';
import navHome from '@/assets/nav-home.png';
import navTournaments from '@/assets/nav-tournaments.png';
import navLeaderboard from '@/assets/nav-leaderboard.png';
import navCasual from '@/assets/nav-casual.png';
import navShop from '@/assets/nav-shop.png';
import navProfile from '@/assets/nav-profile.png';
import navWallet from '@/assets/nav-wallet.png';
import navLogout from '@/assets/nav-logout.png';

import { getTier } from '@/lib/tierConfig';
import { usePresence } from '@/hooks/usePresence';

/* ── Nav Item ── */
interface NavItemProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  disabled?: boolean;
  collapsed?: boolean;
}

function NavItem({ to, icon, label, badge, disabled, collapsed }: NavItemProps) {
  const location = useLocation();
  const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));

  const content = (
    <>
      <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center">{icon}</span>
      <span className={`flex-1 whitespace-nowrap transition-all duration-300 overflow-hidden ${collapsed ? 'opacity-0 w-0 ml-0' : 'opacity-100 ml-0'}`}>
        {label}
      </span>
      {badge && !collapsed && <span className="sidebar-badge">{badge}</span>}
    </>
  );

  if (disabled) {
    return (
      <div className="sidebar-nav-item opacity-40 cursor-not-allowed">
        {content}
      </div>
    );
  }

  return (
    <Link
      to={to}
      title={collapsed ? label : undefined}
      className={`sidebar-nav-item ${isActive ? 'sidebar-nav-item-active' : ''}`}
    >
      {content}
    </Link>
  );
}

/* ── Sidebar ── */
interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user, profile, isAdmin } = useAuth();
  const navigate = useNavigate();
  const onlineUsers = usePresence(user?.id);
  const isOnline = !!user && onlineUsers.has(user.id);

  const [walletData, setWalletData] = useState<{ balance: number; xp: number } | null>(null);
  const [matchCount, setMatchCount] = useState(0);
  const [winRate, setWinRate] = useState(0);

  useEffect(() => {
    if (!user) return;

    supabase
      .from('wallets')
      .select('balance, xp')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setWalletData(data);
      });

    Promise.all([
      supabase.from('matches').select('id, winner_id').eq('player1_id', user.id).eq('status', 'completed'),
      supabase.from('matches').select('id, winner_id').eq('player2_id', user.id).eq('status', 'completed'),
    ]).then(([p1, p2]) => {
      const allMatches = [...(p1.data ?? []), ...(p2.data ?? [])];
      const totalPlayed = allMatches.length;
      const totalWon = allMatches.filter(m => m.winner_id === user.id).length;
      setMatchCount(totalPlayed);
      setWinRate(totalPlayed > 0 ? Math.round((totalWon / totalPlayed) * 100) : 0);
    });
  }, [user]);

  const totalXp = walletData?.xp ?? 0;
  const bp = walletData?.balance ?? 0;
  const tier = getTier(totalXp);
  const xpProgress = tier.max === Infinity ? 100 : ((totalXp - tier.min) / (tier.max - tier.min)) * 100;

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  return (
    <div
      className="flex flex-col h-full border-r border-border/30 transition-all duration-300 ease-in-out flex-shrink-0 overflow-hidden"
      style={{ width: collapsed ? '60px' : '240px', background: 'hsl(var(--sidebar-background))' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 py-4 border-b border-border/20 px-3">
        <img src={bvLogoIcon} alt="BV" className="h-7 w-7 object-contain flex-shrink-0" />
        <img
          src={bvLogoText}
          alt="BrightVerse"
          className={`h-6 w-auto object-contain transition-all duration-300 ${collapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'}`}
        />
      </div>

      {/* Profile Card */}
      {user && profile ? (
        <div className={`border-b border-border/20 transition-all duration-300 ${collapsed ? 'px-2 py-3' : 'py-5'}`}>
          <div className="flex flex-col items-center text-center" style={{ gap: 4 }}>
            {/* Avatar — 87px circle with online dot */}
            <div className="relative">
              <Avatar className={`transition-all duration-300 ${collapsed ? 'h-8 w-8' : 'h-[87px] w-[87px]'}`}>
                <AvatarImage src={profile.avatar_url ?? undefined} />
                <AvatarFallback className={`bg-muted text-primary font-display ${collapsed ? 'text-xs' : 'text-xl'}`}>
                  {profile.username?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              {/* Online status dot */}
              <span
                className={`absolute border-2 border-black rounded-full transition-all duration-300 ${
                  isOnline ? 'bg-[#22c55e]' : 'bg-gray-500'
                } ${collapsed ? 'h-2.5 w-2.5 bottom-0 right-0' : 'h-4 w-4 bottom-1 right-1'}`}
              />
            </div>

            {/* Name & details — hidden when collapsed */}
            <div className={`transition-all duration-300 overflow-hidden w-full ${collapsed ? 'h-0 opacity-0' : 'h-auto opacity-100'}`}>
              {/* Username — Orbitron 24px bold */}
              <h3 className="font-display font-bold text-foreground text-center w-full truncate" style={{ fontSize: 24, lineHeight: '30px' }}>
                {profile.username}
              </h3>
              {/* Display name — Rajdhani 16px regular */}
              {profile.display_name && profile.display_name !== profile.username && (
                <p className="font-body text-center w-full truncate" style={{ fontSize: 16, lineHeight: '20px', color: 'rgba(255, 255, 255, 0.8)' }}>
                  {profile.display_name}
                </p>
              )}

              {/* Tier badge + label — Rajdhani 12px bold */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center justify-center gap-1 w-full cursor-default">
                    <img src={tier.badge} alt={tier.label} className="w-4 h-4 object-contain" />
                    <p className="font-body font-bold text-foreground" style={{ fontSize: 12, lineHeight: '15px' }}>
                      {tier.label}
                    </p>
                  </div>
                </TooltipTrigger>
                <TooltipContent>{tier.label} Tier — earn more XP to rank up!</TooltipContent>
              </Tooltip>

              {/* XP Progress Bar */}
              <div className="w-full mt-1 px-2">
                <div
                  className="w-full overflow-hidden"
                  style={{ height: 4, background: '#000000', border: '1px solid #535353', borderRadius: 5 }}
                >
                  <div style={{ width: `${xpProgress}%`, height: 4, background: '#076BDD', borderRadius: 5 }} />
                </div>
              </div>

              {/* XP value — Rajdhani 12px bold */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <p className="font-body font-bold text-foreground text-center w-full mt-0.5 cursor-default" style={{ fontSize: 12, lineHeight: '15px' }}>
                    {totalXp.toLocaleString()}XP
                  </p>
                </TooltipTrigger>
                <TooltipContent>Experience Points — earn XP by playing</TooltipContent>
              </Tooltip>

              {/* Stats block: Total Matches + BP/WL */}
              <div className="flex flex-col items-start w-full mt-1 px-2" style={{ gap: 1 }}>
                {/* Total Matches — blue top bar */}
                <div
                  className="relative flex items-center justify-center w-full"
                  style={{ height: 17, background: '#076BDD', borderRadius: '5px 5px 0px 0px' }}
                >
                  <span className="font-body font-bold text-foreground text-center" style={{ fontSize: 12, lineHeight: '15px' }}>
                    Total {matchCount} Matches
                  </span>
                </div>
                {/* BP + WL — bordered bottom bar */}
                <div
                  className="flex items-center justify-center w-full"
                  style={{ height: 15, border: '1px solid #076BDC', borderRadius: '0px 0px 5px 5px' }}
                >
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="font-body font-bold text-foreground text-center flex-1 cursor-default" style={{ fontSize: 12, lineHeight: '15px' }}>
                        {bp}BP
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>BrightPoints — your in-app currency</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="font-body font-bold text-foreground text-center flex-1 cursor-default" style={{ fontSize: 12, lineHeight: '15px' }}>
                        {winRate}%WL
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>Your match win percentage</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : !user ? (
        <div className={`border-b border-border/20 transition-all duration-300 ${collapsed ? 'px-2 py-2' : 'px-4 py-4'}`}>
          <Link
            to="/auth"
            title={collapsed ? 'Sign In' : undefined}
            className="flex items-center gap-2 rounded-lg bg-primary/10 border border-primary/20 hover:bg-primary/20 transition-colors p-2.5"
          >
            <LogIn className="h-5 w-5 text-primary flex-shrink-0" />
            <span className={`text-sm text-primary font-body font-semibold whitespace-nowrap transition-all duration-300 overflow-hidden ${collapsed ? 'opacity-0 w-0' : 'opacity-100'}`}>
              Sign In / Join
            </span>
          </Link>
        </div>
      ) : null}

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-4 space-y-1 px-2">
        <p className={`sidebar-section-label px-2 mb-2 whitespace-nowrap overflow-hidden transition-opacity duration-300 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
          Navigation
        </p>

        <NavItem collapsed={collapsed} to="/" icon={<img src={navHome} alt="" className="h-5 w-5" />} label="Home" />
        <NavItem collapsed={collapsed} to="/tournaments" icon={<img src={navTournaments} alt="" className="h-5 w-5" />} label="Tournaments" />
        <NavItem collapsed={collapsed} to="/leaderboard" icon={<img src={navLeaderboard} alt="" className="h-5 w-5" />} label="Leaderboard" />

        <p className={`sidebar-section-label px-2 mt-5 mb-2 whitespace-nowrap overflow-hidden transition-opacity duration-300 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
          Other
        </p>
        <div className={`bg-border/20 mb-3 transition-opacity duration-300 h-px ${collapsed ? 'opacity-0' : 'opacity-100'}`} />

        <NavItem collapsed={collapsed} to="/casual" icon={<img src={navCasual} alt="" className="h-5 w-5" />} label="Casual Games" badge="Soon" disabled />
        <NavItem collapsed={collapsed} to="/shop" icon={<img src={navShop} alt="" className="h-5 w-5" />} label="Shop" />

        <p className={`sidebar-section-label px-2 mt-5 mb-2 whitespace-nowrap overflow-hidden transition-opacity duration-300 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
          Account
        </p>
        <div className={`bg-border/20 mb-3 transition-opacity duration-300 h-px ${collapsed ? 'opacity-0' : 'opacity-100'}`} />

        <NavItem collapsed={collapsed} to="/profile" icon={<img src={navProfile} alt="" className="h-5 w-5" />} label="Profile" />
        <NavItem collapsed={collapsed} to="/wallet" icon={<img src={navWallet} alt="" className="h-5 w-5" />} label="Wallet" />

        {isAdmin && (
          <NavItem collapsed={collapsed} to="/admin" icon={<Shield className="h-5 w-5" />} label="Admin" />
        )}

        {user && (
          <button
            onClick={handleLogout}
            title={collapsed ? 'Log out' : undefined}
            className="sidebar-nav-item w-full text-left"
          >
            <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
              <img src={navLogout} alt="" className="h-5 w-5" />
            </span>
            <span className={`flex-1 whitespace-nowrap transition-all duration-300 overflow-hidden ${collapsed ? 'opacity-0 w-0' : 'opacity-100'}`}>
              Log out
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
