import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DollarSign, Coins, ArrowUpRight, ArrowDownRight, Clock, Loader2, Search, Download, ChevronLeft, ChevronRight, TrendingUp,
} from 'lucide-react';
import { BpIcon } from '@/components/BpIcon';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface SummaryStats {
  totalEntryFees: number;
  totalPayoutsPaid: number;
  totalBPDistributed: number;
  pendingPayouts: number;
  manualAEDCredits: number;
  manualBPCredits: number;
}

interface FinancesDashboardProps {
  isActive?: boolean;
}

const PAGE_SIZE = 25;

function Pagination({ page, totalItems, onPageChange }: { page: number; totalItems: number; onPageChange: (p: number) => void }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between pt-4 border-t border-border/30">
      <p className="text-xs text-muted-foreground">
        Page {page} of {totalPages} ({totalItems} items)
      </p>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function paginate<T>(items: T[], page: number): T[] {
  const start = (page - 1) * PAGE_SIZE;
  return items.slice(start, start + PAGE_SIZE);
}

export function FinancesDashboard({ isActive }: FinancesDashboardProps) {
  const { user } = useAuth();
  const [stats, setStats] = useState<SummaryStats>({
    totalEntryFees: 0, totalPayoutsPaid: 0, totalBPDistributed: 0, pendingPayouts: 0, manualAEDCredits: 0, manualBPCredits: 0,
  });
  const [entryFees, setEntryFees] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [bpLedger, setBpLedger] = useState<any[]>([]);
  const [aedLedger, setAedLedger] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [usernameMap, setUsernameMap] = useState<Map<string, string>>(new Map());

  // Pagination state
  const [entryFeesPage, setEntryFeesPage] = useState(1);
  const [payoutsPage, setPayoutsPage] = useState(1);
  const [bpLedgerPage, setBpLedgerPage] = useState(1);
  const [aedLedgerPage, setAedLedgerPage] = useState(1);

  // Manual adjustment state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [adjustType, setAdjustType] = useState<'bp' | 'aed'>('bp');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    if (isActive) {
      fetchAll();
    }
  }, [isActive]);

  const fetchAll = async () => {
    setLoading(true);
    await Promise.all([fetchStats(), fetchLedgerData()]);
    setLoading(false);
  };

  const fetchStats = async () => {
    const [feesRes, paidRes, pendingRes, bpRes, manualAedRes, manualBpRes] = await Promise.all([
      supabase.from('tournament_payments').select('amount_aed').eq('status', 'completed'),
      supabase.from('payout_requests').select('amount').eq('status', 'approved'),
      supabase.from('payout_requests').select('amount').eq('status', 'pending'),
      supabase.from('wallet_transactions').select('amount').in('type', ['match_win', 'tournament_win', 'tournament_refund', 'admin_adjustment', 'admin_bp_credit', 'participation', 'shop_redemption']).gt('amount', 0),
      supabase.from('wallet_transactions').select('amount').eq('type', 'admin_aed_credit'),
      supabase.from('wallet_transactions').select('amount').eq('type', 'admin_bp_credit'),
    ]);

    setStats({
      totalEntryFees: (feesRes.data ?? []).reduce((s, r) => s + r.amount_aed, 0),
      totalPayoutsPaid: (paidRes.data ?? []).reduce((s, r) => s + r.amount, 0),
      pendingPayouts: (pendingRes.data ?? []).reduce((s, r) => s + r.amount, 0),
      totalBPDistributed: (bpRes.data ?? []).reduce((s, r) => s + r.amount, 0),
      manualAEDCredits: (manualAedRes.data ?? []).reduce((s, r) => s + r.amount, 0),
      manualBPCredits: (manualBpRes.data ?? []).reduce((s, r) => s + r.amount, 0),
    });
  };

  const fetchLedgerData = async () => {
    const [feesRes, payoutsRes, bpRes, aedRes] = await Promise.all([
      supabase.from('tournament_payments').select('*, tournament:tournaments(name)').eq('status', 'completed').order('completed_at', { ascending: false }).limit(500),
      supabase.from('payout_requests').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.from('wallet_transactions').select('*').in('type', ['match_win', 'tournament_win', 'tournament_refund', 'admin_adjustment', 'admin_bp_credit', 'participation', 'shop_redemption']).order('created_at', { ascending: false }).limit(500),
      supabase.from('wallet_transactions').select('*').in('type', ['admin_aed_credit', 'payout', 'prize_aed', 'entry_fee_refund']).order('created_at', { ascending: false }).limit(500),
    ]);

    const fees = feesRes.data ?? [];
    const payoutsData = payoutsRes.data ?? [];
    const bp = bpRes.data ?? [];
    const aed = aedRes.data ?? [];

    setEntryFees(fees);
    setPayouts(payoutsData);
    setBpLedger(bp);
    setAedLedger(aed);
    setEntryFeesPage(1);
    setPayoutsPage(1);
    setBpLedgerPage(1);
    setAedLedgerPage(1);

    // Collect all unique user_ids and fetch usernames
    const allUserIds = new Set<string>();
    fees.forEach(f => allUserIds.add(f.user_id));
    payoutsData.forEach(p => allUserIds.add(p.user_id));
    bp.forEach(tx => allUserIds.add(tx.user_id));
    aed.forEach(tx => allUserIds.add(tx.user_id));

    const userIdArray = Array.from(allUserIds);
    if (userIdArray.length > 0) {
      // Batch in chunks of 50
      const map = new Map<string, string>();
      for (let i = 0; i < userIdArray.length; i += 50) {
        const chunk = userIdArray.slice(i, i + 50);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, username')
          .in('user_id', chunk);
        (profiles ?? []).forEach(p => map.set(p.user_id, p.username));
      }
      setUsernameMap(map);
    }
  };

  const getUsername = (userId: string) => usernameMap.get(userId) ?? userId.slice(0, 8) + '…';

  const handleUserSearch = async (query: string) => {
    setSearchQuery(query);
    setSelectedUser(null);
    if (query.length < 2) { setSearchResults([]); return; }
    const { data } = await supabase
      .from('profiles')
      .select('user_id, username, display_name, first_name, last_name')
      .or(`username.ilike.%${query}%,display_name.ilike.%${query}%,first_name.ilike.%${query}%,last_name.ilike.%${query}%`)
      .limit(10);
    setSearchResults(data ?? []);
  };

  const handleManualAdjust = async () => {
    if (!selectedUser || !adjustAmount || !adjustReason.trim() || !user) return;
    const amount = parseInt(adjustAmount, 10);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Amount must be a positive number.');
      return;
    }
    if (adjustReason.trim().length < 5) {
      toast.error('Please provide a detailed reason (min 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      if (adjustType === 'bp') {
        const { error } = await supabase.rpc('award_points', {
          _user_id: selectedUser.user_id,
          _amount: amount,
          _type: 'admin_bp_credit',
          _description: `Manual BP credit: ${adjustReason.trim()}`,
        });
        if (error) throw error;
      } else {
        const { error: txError } = await supabase.from('wallet_transactions').insert({
          user_id: selectedUser.user_id,
          amount,
          type: 'admin_aed_credit',
          description: `Manual AED credit: ${adjustReason.trim()}`,
        });
        if (txError) throw txError;
      }

      // Notify the user about the credit
      await supabase.rpc('notify_user', {
        _user_id: selectedUser.user_id,
        _type: 'wallet',
        _title: adjustType === 'bp' ? 'BP Credited to Your Wallet' : 'AED Credited to Your Wallet',
        _message: `You have been credited ${amount} ${adjustType.toUpperCase()}. Reason: ${adjustReason.trim()}`,
        _link: '/wallet',
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        action: adjustType === 'bp' ? 'MANUAL_BP_CREDIT' : 'MANUAL_AED_CREDIT',
        entity_type: 'wallet',
        entity_id: selectedUser.user_id,
        reason: adjustReason.trim(),
        metadata: { amount, username: selectedUser.username },
      });

      toast.success(`${amount} ${adjustType.toUpperCase()} credited to ${selectedUser.username}.`);
      setSelectedUser(null);
      setAdjustAmount('');
      setAdjustReason('');
      setSearchQuery('');
      fetchAll();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fmtDate = (d: string | null) => d ? format(new Date(d), 'dd MMM yyyy HH:mm') : '—';

  const downloadCSV = (filename: string, headers: string[], rows: string[][]) => {
    const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [headers.join(','), ...rows.map(r => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportEntryFees = () => downloadCSV('entry-fees',
    ['Tournament', 'Username', 'Amount (AED)', 'Date'],
    entryFees.map(f => [f.tournament?.name ?? '', getUsername(f.user_id), String(f.amount_aed), fmtDate(f.completed_at)])
  );

  const exportPayouts = () => downloadCSV('payouts',
    ['Username', 'Amount (AED)', 'Status', 'Requested', 'Reviewed'],
    payouts.map(p => [getUsername(p.user_id), String(p.amount), p.status, fmtDate(p.created_at), fmtDate(p.reviewed_at)])
  );

  const exportBPLedger = () => downloadCSV('bp-ledger',
    ['Username', 'Amount', 'Type', 'Description', 'Date'],
    bpLedger.map(tx => [getUsername(tx.user_id), String(tx.amount), tx.type, tx.description ?? '', fmtDate(tx.created_at)])
  );

  const exportAEDLedger = () => downloadCSV('aed-ledger',
    ['Username', 'Amount', 'Type', 'Description', 'Date'],
    aedLedger.map(tx => [getUsername(tx.user_id), String(tx.amount), tx.type, tx.description ?? '', fmtDate(tx.created_at)])
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const netRevenue = stats.totalEntryFees - stats.totalPayoutsPaid - stats.manualAEDCredits;

  return (
    <div className="space-y-6">
      {/* Header with refresh */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Last updated: {format(new Date(), 'dd MMM yyyy HH:mm:ss')}
        </p>
        <Button variant="outline" size="sm" onClick={fetchAll} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Download className="h-4 w-4 mr-1" />}
          Refresh
        </Button>
      </div>

      {/* Summary Cards — Row 1: AED */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">AED Overview</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="glass-card border-glow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Entry Fees Collected</p>
                  <p className="text-2xl font-display">{stats.totalEntryFees} AED</p>
                </div>
                <ArrowUpRight className="h-7 w-7 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-glow-magenta">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Payouts Paid</p>
                  <p className="text-2xl font-display">{stats.totalPayoutsPaid} AED</p>
                </div>
                <ArrowDownRight className="h-7 w-7 text-secondary" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card" style={{ boxShadow: stats.pendingPayouts > 0 ? 'var(--shadow-magenta)' : undefined }}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Payouts</p>
                  <p className="text-2xl font-display">{stats.pendingPayouts} AED</p>
                </div>
                <Clock className="h-7 w-7 text-warning" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-glow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Manual AED Credits</p>
                  <p className="text-2xl font-display">{stats.manualAEDCredits} AED</p>
                </div>
                <DollarSign className="h-7 w-7 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card className={`glass-card ${netRevenue >= 0 ? 'border-glow' : 'border-glow-magenta'}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Net Revenue</p>
                  <p className={`text-2xl font-display ${netRevenue >= 0 ? 'text-success' : 'text-destructive'}`}>{netRevenue} AED</p>
                </div>
                <TrendingUp className={`h-7 w-7 ${netRevenue >= 0 ? 'text-success' : 'text-destructive'}`} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Summary Cards — Row 2: BP */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider flex items-center gap-1"><BpIcon size={14} /> Overview</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground flex items-center gap-1"><BpIcon size={14} /> Distributed</p>
                  <p className="text-2xl font-display flex items-center gap-1">{stats.totalBPDistributed.toLocaleString()} <BpIcon size={20} /></p>
                </div>
                <Coins className="h-7 w-7 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">Manual <BpIcon size={14} /> Credits</p>
                  <p className="text-2xl font-display flex items-center gap-1">{stats.manualBPCredits.toLocaleString()} <BpIcon size={20} /></p>
                </div>
                <Coins className="h-7 w-7 text-secondary" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Ledger Tabs */}
      <Tabs defaultValue="entry-fees" className="space-y-4">
        <TabsList className="bg-muted/50 flex h-auto flex-wrap justify-start gap-2 p-1">
          <TabsTrigger value="entry-fees">Entry Fees</TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
          <TabsTrigger value="bp-ledger"><BpIcon size={14} /> Ledger</TabsTrigger>
          <TabsTrigger value="aed-ledger">AED Ledger</TabsTrigger>
          <TabsTrigger value="manual">Manual Adjustment</TabsTrigger>
        </TabsList>

        {/* Entry Fees */}
        <TabsContent value="entry-fees">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-display tracking-wider text-lg">Entry Fees History</CardTitle>
              <Button variant="outline" size="sm" onClick={exportEntryFees} disabled={entryFees.length === 0}><Download className="h-4 w-4 mr-1" />CSV</Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tournament</TableHead>
                      <TableHead>Username</TableHead>
                      <TableHead>Amount (AED)</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entryFees.length === 0 && (
                      <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No entry fees recorded.</TableCell></TableRow>
                    )}
                    {paginate(entryFees, entryFeesPage).map((fee) => (
                      <TableRow key={fee.id}>
                        <TableCell className="font-medium">{fee.tournament?.name ?? '—'}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">@{getUsername(fee.user_id)}</TableCell>
                        <TableCell>{fee.amount_aed} AED</TableCell>
                        <TableCell className="text-sm">{fmtDate(fee.completed_at)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pagination page={entryFeesPage} totalItems={entryFees.length} onPageChange={setEntryFeesPage} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payouts */}
        <TabsContent value="payouts">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-display tracking-wider text-lg">Payout Requests</CardTitle>
              <Button variant="outline" size="sm" onClick={exportPayouts} disabled={payouts.length === 0}><Download className="h-4 w-4 mr-1" />CSV</Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Username</TableHead>
                      <TableHead>Amount (AED)</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Requested</TableHead>
                      <TableHead>Reviewed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payouts.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No payouts.</TableCell></TableRow>
                    )}
                    {paginate(payouts, payoutsPage).map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="text-sm text-muted-foreground">@{getUsername(p.user_id)}</TableCell>
                        <TableCell>{p.amount} AED</TableCell>
                        <TableCell>
                          <Badge variant={p.status === 'approved' ? 'default' : p.status === 'rejected' ? 'destructive' : 'secondary'}>
                            {p.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{fmtDate(p.created_at)}</TableCell>
                        <TableCell className="text-sm">{fmtDate(p.reviewed_at)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pagination page={payoutsPage} totalItems={payouts.length} onPageChange={setPayoutsPage} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* BP Ledger */}
        <TabsContent value="bp-ledger">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-display tracking-wider text-lg flex items-center gap-2"><BpIcon size={18} /> Transaction Ledger</CardTitle>
              <Button variant="outline" size="sm" onClick={exportBPLedger} disabled={bpLedger.length === 0}><Download className="h-4 w-4 mr-1" />CSV</Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Username</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bpLedger.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No transactions.</TableCell></TableRow>
                    )}
                    {paginate(bpLedger, bpLedgerPage).map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="text-sm text-muted-foreground">@{getUsername(tx.user_id)}</TableCell>
                        <TableCell className={tx.amount > 0 ? 'text-success' : 'text-destructive'}>{tx.amount > 0 ? '+' : ''}{tx.amount}</TableCell>
                        <TableCell><Badge variant="outline">{tx.type}</Badge></TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">{tx.description ?? '—'}</TableCell>
                        <TableCell className="text-sm">{fmtDate(tx.created_at)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pagination page={bpLedgerPage} totalItems={bpLedger.length} onPageChange={setBpLedgerPage} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* AED Ledger */}
        <TabsContent value="aed-ledger">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-display tracking-wider text-lg">AED Transaction Ledger</CardTitle>
              <Button variant="outline" size="sm" onClick={exportAEDLedger} disabled={aedLedger.length === 0}><Download className="h-4 w-4 mr-1" />CSV</Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Username</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {aedLedger.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No AED transactions.</TableCell></TableRow>
                    )}
                    {paginate(aedLedger, aedLedgerPage).map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="text-sm text-muted-foreground">@{getUsername(tx.user_id)}</TableCell>
                        <TableCell className={tx.amount > 0 ? 'text-success' : 'text-destructive'}>{tx.amount > 0 ? '+' : ''}{tx.amount}</TableCell>
                        <TableCell><Badge variant="outline">{tx.type}</Badge></TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">{tx.description ?? '—'}</TableCell>
                        <TableCell className="text-sm">{fmtDate(tx.created_at)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pagination page={aedLedgerPage} totalItems={aedLedger.length} onPageChange={setAedLedgerPage} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Manual Adjustment */}
        <TabsContent value="manual">
          <Card className="glass-card">
            <CardHeader><CardTitle className="font-display tracking-wider text-lg flex items-center gap-2">Manual <BpIcon size={18} /> / AED Credit</CardTitle></CardHeader>
            <CardContent className="space-y-6 max-w-lg">
              <div className="space-y-2">
                <Label>Search User by Name or Username</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder="Type name or username…"
                    value={searchQuery}
                    onChange={(e) => handleUserSearch(e.target.value)}
                  />
                </div>
                {searchResults.length > 0 && !selectedUser && (
                  <div className="border border-border rounded-md bg-popover max-h-40 overflow-y-auto">
                    {searchResults.map((p) => {
                      const fullName = [p.first_name, p.last_name].filter(Boolean).join(' ');
                      return (
                        <button
                          key={p.user_id}
                          className="w-full text-left px-3 py-2 hover:bg-muted text-sm"
                          onClick={() => { setSelectedUser(p); setSearchResults([]); setSearchQuery(p.username); }}
                        >
                          <span className="font-medium">@{p.username}</span>
                          {(p.display_name || fullName) && (
                            <span className="text-muted-foreground ml-2">
                              ({p.display_name || fullName})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
                {selectedUser && (
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">@{selectedUser.username}</Badge>
                    {selectedUser.display_name && <span className="text-sm text-muted-foreground">{selectedUser.display_name}</span>}
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedUser(null); setSearchQuery(''); }}>Change</Button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Credit Type</Label>
                <Select value={adjustType} onValueChange={(v) => setAdjustType(v as 'bp' | 'aed')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bp">BP (BrightPoints)</SelectItem>
                    <SelectItem value="aed">AED (Cash)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  min="1"
                  placeholder="Enter amount"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Reason <span className="text-destructive">*</span></Label>
                <Textarea
                  placeholder="Explain why this adjustment is being made (mandatory)…"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  rows={3}
                />
              </div>

              <Button
                onClick={() => setConfirmOpen(true)}
                disabled={!selectedUser || !adjustAmount || !adjustReason.trim() || submitting}
                className="w-full"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <DollarSign className="h-4 w-4 mr-2" />}
                Apply {adjustType.toUpperCase()} Credit
              </Button>

              <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirm Credit</AlertDialogTitle>
                    <AlertDialogDescription>
                      You are about to credit <strong>{adjustAmount} {adjustType.toUpperCase()}</strong> to <strong>@{selectedUser?.username}</strong>.
                      <br /><br />
                      <span className="text-muted-foreground">Reason: {adjustReason}</span>
                      <br /><br />
                      This action cannot be undone. Are you sure?
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => { setConfirmOpen(false); handleManualAdjust(); }}>
                      Confirm
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
