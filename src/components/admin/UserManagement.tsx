import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Search, Loader2, Ban, ShieldCheck, Coins, DollarSign, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface UserRow {
  user_id: string;
  username: string;
  display_name: string | null;
  created_at: string;
  banned: boolean;
  email?: string;
  wallet?: { balance: number; xp: number } | null;
}

const PAGE_SIZE = 20;

export function UserManagement() {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [creditUser, setCreditUser] = useState<UserRow | null>(null);
  const [creditType, setCreditType] = useState<'bp' | 'aed'>('bp');
  const [creditAmount, setCreditAmount] = useState('');
  const [creditReason, setCreditReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, username, display_name, created_at, banned')
      .order('created_at', { ascending: false })
      .limit(1000);

    if (!profiles || profiles.length === 0) {
      setUsers([]);
      setLoading(false);
      return;
    }

    const userIds = profiles.map((p) => p.user_id);
    const { data: wallets } = await supabase
      .from('wallets')
      .select('user_id, balance, xp')
      .in('user_id', userIds);

    const walletMap = new Map(
      (wallets ?? []).map((w) => [w.user_id, { balance: w.balance, xp: w.xp }])
    );

    // Fetch emails via edge function
    let emailMap: Record<string, string> = {};
    try {
      const { data: emailData } = await supabase.functions.invoke('get-user-emails', {
        body: { user_ids: userIds },
      });
      emailMap = emailData?.emails ?? {};
    } catch {
      // Silently fail — emails are optional
    }

    setUsers(
      profiles.map((p) => ({
        ...p,
        email: emailMap[p.user_id] ?? undefined,
        wallet: walletMap.get(p.user_id) ?? null,
      }))
    );
    setLoading(false);
  };

  const toggleBan = async (target: UserRow) => {
    if (!user) return;
    const newBanned = !target.banned;
    const { error } = await supabase
      .from('profiles')
      .update({ banned: newBanned })
      .eq('user_id', target.user_id);

    if (error) {
      toast.error(error.message);
      return;
    }

    await supabase.from('admin_audit_log').insert({
      admin_id: user.id,
      action: newBanned ? 'BAN_USER' : 'UNBAN_USER',
      entity_type: 'user',
      entity_id: target.user_id,
      reason: newBanned ? 'Banned by admin' : 'Unbanned by admin',
      metadata: { username: target.username },
    });

    // Notify banned user
    if (newBanned) {
      await supabase.rpc('notify_user' as any, {
        _user_id: target.user_id,
        _type: 'account_banned',
        _title: 'Account Restricted',
        _message: 'Your account has been restricted due to a policy violation. Contact support@brightverse.gg if you believe this is an error.',
      });
    }

    toast.success(`${newBanned ? 'User banned' : 'User unbanned'}: ${target.username}`);
    setUsers((prev) =>
      prev.map((u) => (u.user_id === target.user_id ? { ...u, banned: newBanned } : u))
    );
  };

  const handleCredit = async () => {
    if (!creditUser || !user || !creditReason.trim()) return;
    const amount = parseInt(creditAmount, 10);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Must be a positive number.');
      return;
    }
    if (creditReason.trim().length < 5) {
      toast.error('Min 5 characters for reason.');
      return;
    }

    setSubmitting(true);
    try {
      if (creditType === 'bp') {
        const { error } = await supabase.rpc('award_points', {
          _user_id: creditUser.user_id,
          _amount: amount,
          _type: 'admin_bp_credit',
          _description: `Manual BP credit: ${creditReason.trim()}`,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from('wallet_transactions').insert({
          user_id: creditUser.user_id,
          amount,
          type: 'admin_aed_credit',
          description: `Manual AED credit: ${creditReason.trim()}`,
        });
        if (error) throw error;
      }

      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        action: creditType === 'bp' ? 'MANUAL_BP_CREDIT' : 'MANUAL_AED_CREDIT',
        entity_type: 'wallet',
        entity_id: creditUser.user_id,
        reason: creditReason.trim(),
        metadata: { amount, username: creditUser.username },
      });

      toast.success(`${amount} ${creditType.toUpperCase()} → ${creditUser.username}`);
      setCreditUser(null);
      setCreditAmount('');
      setCreditReason('');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Filter by username or email
  const filtered = useMemo(() => {
    if (search.length < 2) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q))
    );
  }, [users, search]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedUsers = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Reset to page 1 when search changes
  useEffect(() => {
    setPage(1);
  }, [search]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by username or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Users Table */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="font-display tracking-wider text-lg">
            Platform Users ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Display Name</TableHead>
                  <TableHead>BP Balance</TableHead>
                  <TableHead>XP</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedUsers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                      No users found.
                    </TableCell>
                  </TableRow>
                )}
                {paginatedUsers.map((u) => (
                  <TableRow key={u.user_id}>
                    <TableCell className="font-medium">{u.username}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{u.email ?? '—'}</TableCell>
                    <TableCell>{u.display_name ?? '—'}</TableCell>
                    <TableCell>{u.wallet?.balance?.toLocaleString() ?? 0} BP</TableCell>
                    <TableCell>{u.wallet?.xp?.toLocaleString() ?? 0}</TableCell>
                    <TableCell className="text-sm">
                      {format(new Date(u.created_at), 'dd MMM yyyy')}
                    </TableCell>
                    <TableCell>
                      {u.banned ? (
                        <Badge variant="destructive">Banned</Badge>
                      ) : (
                        <Badge variant="secondary">Active</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setCreditUser(u);
                            setCreditType('bp');
                            setCreditAmount('');
                            setCreditReason('');
                          }}
                        >
                          <Coins className="h-3.5 w-3.5 mr-1" />
                          Credit
                        </Button>
                        <Button
                          variant={u.banned ? 'default' : 'destructive'}
                          size="sm"
                          onClick={() => toggleBan(u)}
                        >
                          {u.banned ? (
                            <><ShieldCheck className="h-3.5 w-3.5 mr-1" /> Unban</>
                          ) : (
                            <><Ban className="h-3.5 w-3.5 mr-1" /> Ban</>
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/40 relative z-10">
              <p className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="flex items-center justify-center w-8 h-8 rounded-md border border-white/10 bg-white/5 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(pg => (
                  <button
                    key={pg}
                    type="button"
                    onClick={() => setPage(pg)}
                    className={`flex items-center justify-center w-8 h-8 rounded-md text-xs font-display transition-colors ${
                      pg === currentPage
                        ? 'bg-[#076BDD] text-white border border-[#076BDD]'
                        : 'border border-white/10 bg-white/5 text-white hover:bg-white/10'
                    }`}
                  >
                    {pg}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="flex items-center justify-center w-8 h-8 rounded-md border border-white/10 bg-white/5 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Credit Dialog */}
      <Dialog open={!!creditUser} onOpenChange={(open) => !open && setCreditUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display tracking-wider">
              Credit {creditUser?.username}
            </DialogTitle>
            <DialogDescription>
              Add BrightPoints or AED to this user's wallet.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={creditType} onValueChange={(v) => setCreditType(v as 'bp' | 'aed')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bp">
                    <span className="flex items-center gap-2"><Coins className="h-4 w-4" /> BrightPoints (BP)</span>
                  </SelectItem>
                  <SelectItem value="aed">
                    <span className="flex items-center gap-2"><DollarSign className="h-4 w-4" /> AED</span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Amount</Label>
              <Input
                type="number"
                min={1}
                placeholder="Enter amount"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Reason (required)</Label>
              <Textarea
                placeholder="Why is this credit being issued?"
                value={creditReason}
                onChange={(e) => setCreditReason(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreditUser(null)}>Cancel</Button>
            <Button onClick={handleCredit} disabled={submitting || !creditAmount || !creditReason.trim()}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Apply Credit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
