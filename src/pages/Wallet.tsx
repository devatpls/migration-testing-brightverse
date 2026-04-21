import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { WalletCard } from '@/components/wallet/WalletCard';
import { Button } from '@/components/ui/button';
import { Loader2, Wallet as WalletIcon, LogIn } from 'lucide-react';
import bvLogoText from '@/assets/bv-logo-text.png';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';

export default function Wallet() {
  const { user, profile, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
              <WalletIcon className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-3xl text-glow tracking-wider">Digital Wallet</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Manage your points &amp; AED earnings</p>
            </div>
          </div>

          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="glass-card rounded-2xl border border-primary/30 p-8 text-center max-w-sm shadow-2xl">
              <img src={bvLogoIcon} alt="BV" className="h-10 w-auto mx-auto mb-2 object-contain" />
              <img src={bvLogoText} alt="BV" className="h-8 w-auto mx-auto mb-4 object-contain" />
              <h2 className="font-display text-xl tracking-wider mb-2">Your Digital Wallet</h2>
              <p className="text-muted-foreground text-sm mb-6">
                Sign in to view your BP balance, AED earnings, transaction history, and request payouts.
              </p>
              <Link to="/auth">
                <Button variant="neon" className="w-full gap-2">
                  <LogIn className="h-4 w-4" />
                  Sign In / Join Free
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (user && !profile) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center space-y-3">
            <p className="text-destructive font-semibold">Profile not found.</p>
            <p className="text-muted-foreground text-sm">Please contact support or try signing out and back in.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-[1160px] animate-fade-in">
        <h1 className="font-display text-2xl md:text-3xl tracking-wider text-foreground mb-4">WALLET</h1>
        <div className="w-full mb-8" style={{ height: '2px', background: '#FFFFFF' }} />

        <WalletCard />
      </div>
    </Layout>
  );
}
