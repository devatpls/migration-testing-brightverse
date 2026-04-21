import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Shield, Trophy, Users, ClipboardCheck, History,
  Loader2, Eye, Coins, ScrollText, DollarSign, ShoppingBag,
} from 'lucide-react';
import { TournamentManagement } from '@/components/admin/TournamentManagement';
import { PendingApprovals } from '@/components/admin/PendingApprovals';
import { AuditLog } from '@/components/admin/AuditLog';
import { PayoutManagement } from '@/components/admin/PayoutManagement';
import { GameRulesManagement } from '@/components/admin/GameRulesManagement';
import { FinancesDashboard } from '@/components/admin/FinancesDashboard';
import { UserManagement } from '@/components/admin/UserManagement';
import { ShopManagement } from '@/components/admin/ShopManagement';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { isAdmin, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('tournaments');
  const [stats, setStats] = useState({
    totalTournaments: 0,
    activeTournaments: 0,
    pendingApprovals: 0,
    totalParticipants: 0,
  });

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      navigate('/');
    }
  }, [isAdmin, authLoading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchStats();
    }
  }, [isAdmin]);

  const fetchStats = async () => {
    const [tournamentsResult, activeResult, pendingResult, participantsResult] = await Promise.all([
      supabase.from('tournaments').select('*', { count: 'exact', head: true }),
      supabase.from('tournaments').select('*', { count: 'exact', head: true }).in('status', ['open', 'started']),
      supabase.from('matches').select('*', { count: 'exact', head: true }).eq('status', 'pending_review'),
      supabase.from('participants').select('*', { count: 'exact', head: true }),
    ]);

    setStats({
      totalTournaments: tournamentsResult.count ?? 0,
      activeTournaments: activeResult.count ?? 0,
      pendingApprovals: pendingResult.count ?? 0,
      totalParticipants: participantsResult.count ?? 0,
    });
  };

  if (authLoading || !isAdmin) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 animate-fade-in">
        <h1 className="font-display text-2xl md:text-3xl tracking-wider text-foreground mb-4">ADMIN DASHBOARD</h1>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="glass-card border-glow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Tournaments</p>
                  <p className="text-3xl font-display">{stats.totalTournaments}</p>
                </div>
                <Trophy className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-glow-magenta">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Tournaments</p>
                  <p className="text-3xl font-display">{stats.activeTournaments}</p>
                </div>
                <Eye className="h-8 w-8 text-secondary" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card" style={{ boxShadow: stats.pendingApprovals > 0 ? 'var(--shadow-magenta)' : undefined }}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Approvals</p>
                  <p className="text-3xl font-display">{stats.pendingApprovals}</p>
                </div>
                <ClipboardCheck className="h-8 w-8 text-warning" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Participants</p>
                  <p className="text-3xl font-display">{stats.totalParticipants}</p>
                </div>
                <Users className="h-8 w-8 text-accent" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="tournaments" className="space-y-6" onValueChange={(v) => setActiveTab(v)} value={activeTab}>
          <div>
            <TabsList className="tabs-underline">
              <TabsTrigger value="tournaments" className="tab-underline-trigger flex items-center gap-2">
                <Trophy className="h-3.5 w-3.5" />
                Tournaments
              </TabsTrigger>
              <TabsTrigger value="game-rules" className="tab-underline-trigger flex items-center gap-2">
                <ScrollText className="h-3.5 w-3.5" />
                Game Rules
              </TabsTrigger>
              <TabsTrigger value="approvals" className="tab-underline-trigger flex items-center gap-2">
                <ClipboardCheck className="h-3.5 w-3.5" />
                Pending Approvals
                {stats.pendingApprovals > 0 && (
                  <span className="ml-1 px-2 py-0.5 bg-warning text-warning-foreground rounded-full text-xs">
                    {stats.pendingApprovals}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="payouts" className="tab-underline-trigger flex items-center gap-2">
                <Coins className="h-3.5 w-3.5" />
                Payouts
              </TabsTrigger>
              <TabsTrigger value="finances" className="tab-underline-trigger flex items-center gap-2">
                <DollarSign className="h-3.5 w-3.5" />
                Finances
              </TabsTrigger>
              <TabsTrigger value="users" className="tab-underline-trigger flex items-center gap-2">
                <Users className="h-3.5 w-3.5" />
                Users
              </TabsTrigger>
              <TabsTrigger value="shop" className="tab-underline-trigger flex items-center gap-2">
                <ShoppingBag className="h-3.5 w-3.5" />
                Shop
              </TabsTrigger>
              <TabsTrigger value="audit" className="tab-underline-trigger flex items-center gap-2">
                <History className="h-3.5 w-3.5" />
                Audit Log
              </TabsTrigger>
            </TabsList>
            <div className="w-full mb-6" style={{ height: '2px', background: '#FFFFFF' }} />
          </div>

          <TabsContent value="tournaments">
            <TournamentManagement onUpdate={fetchStats} />
          </TabsContent>

          <TabsContent value="game-rules">
            <GameRulesManagement />
          </TabsContent>

          <TabsContent value="approvals">
            <PendingApprovals onUpdate={fetchStats} />
          </TabsContent>

          <TabsContent value="payouts">
            <PayoutManagement onUpdate={fetchStats} />
          </TabsContent>

          <TabsContent value="finances">
            <FinancesDashboard isActive={activeTab === 'finances'} />
          </TabsContent>

          <TabsContent value="users">
            <UserManagement />
          </TabsContent>

          <TabsContent value="shop">
            <ShopManagement />
          </TabsContent>

          <TabsContent value="audit">
            <AuditLog />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}