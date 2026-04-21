import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CheckCircle, XCircle, Loader2, Coins, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface PayoutRequest {
  id: string;
  user_id: string;
  amount: number;
  status: string;
  created_at: string;
  rejection_reason: string | null;
  reviewed_at: string | null;
  profile?: { username: string; display_name: string | null };
  bank?: BankInfo | null;
}

interface BankInfo {
  country: string;
  bank_name: string;
  account_holder_name: string;
  iban: string | null;
  swift_code: string | null;
  account_number: string | null;
  routing_number: string | null;
  sort_code: string | null;
  ifsc_code: string | null;
  branch_name: string | null;
  bsb_number: string | null;
}

interface PayoutManagementProps {
  onUpdate: () => void;
}

const statusTabConfig = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Paid' },
  { value: 'rejected', label: 'Rejected' },
];

export function PayoutManagement({ onUpdate }: PayoutManagementProps) {
  const { user } = useAuth();
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPayout, setSelectedPayout] = useState<PayoutRequest | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    fetchPayouts();
  }, []);

  const fetchPayouts = async () => {
    setIsLoading(true);
    const { data } = await supabase
      .from('payout_requests')
      .select('*')
      .order('created_at', { ascending: false });

    const enriched = await Promise.all(
      (data ?? []).map(async (p) => {
        const [profileRes, bankRes] = await Promise.all([
          supabase.from('profiles').select('username, display_name').eq('user_id', p.user_id).single(),
          supabase.from('bank_details').select('country, bank_name, account_holder_name, iban, swift_code, account_number, routing_number, sort_code, ifsc_code, branch_name, bsb_number').eq('user_id', p.user_id).maybeSingle(),
        ]);
        return {
          ...p,
          profile: profileRes.data ?? undefined,
          bank: bankRes.data ?? null,
        };
      })
    );

    setPayouts(enriched);
    setIsLoading(false);
  };

  const handleMarkPaid = async () => {
    if (!selectedPayout || !user) return;
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('payout_requests')
        .update({ status: 'approved', reviewed_by: user.id, reviewed_at: new Date().toISOString() })
        .eq('id', selectedPayout.id);
      if (error) throw error;

      // AED payouts are tracked via transactions only — do NOT touch wallets.balance (which is BP)
      await supabase.from('wallet_transactions').insert({
        user_id: selectedPayout.user_id,
        amount: -selectedPayout.amount,
        type: 'payout',
        description: 'Payout marked as paid by admin',
        reference_id: selectedPayout.id,
      });

      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        entity_type: 'PAYOUT',
        entity_id: selectedPayout.id,
        action: 'MARKED_PAID',
        metadata: { amount: selectedPayout.amount, user_id: selectedPayout.user_id },
      });

      // Notify user about payout
      await supabase.rpc('notify_user' as any, {
        _user_id: selectedPayout.user_id,
        _type: 'payout_update',
        _title: 'Payout Approved',
        _message: `Your payout request of ${selectedPayout.amount} AED has been approved and processed.`,
        _link: '/wallet',
      });

      toast.success('Payout marked as paid!');
      setSelectedPayout(null);
      fetchPayouts();
      onUpdate();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to mark payout as paid');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedPayout || !user || !rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('payout_requests')
        .update({
          status: 'rejected',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          rejection_reason: rejectionReason,
        })
        .eq('id', selectedPayout.id);
      if (error) throw error;

      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        entity_type: 'PAYOUT',
        entity_id: selectedPayout.id,
        action: 'REJECTED',
        reason: rejectionReason,
      });

      // Notify user about rejection
      await supabase.rpc('notify_user' as any, {
        _user_id: selectedPayout.user_id,
        _type: 'payout_update',
        _title: 'Payout Rejected',
        _message: `Your payout request of ${selectedPayout.amount} AED was rejected. Reason: ${rejectionReason}`,
        _link: '/wallet',
      });

      toast.success('Payout rejected');
      setSelectedPayout(null);
      setRejectionReason('');
      fetchPayouts();
      onUpdate();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to reject payout');
    } finally {
      setActionLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const counts = {
    pending: payouts.filter(p => p.status === 'pending').length,
    approved: payouts.filter(p => p.status === 'approved').length,
    rejected: payouts.filter(p => p.status === 'rejected').length,
  };

  const filtered = payouts.filter(p => p.status === activeTab);

  const renderBankDetails = (bank: BankInfo | null | undefined) => {
    if (!bank) return <p className="text-sm text-muted-foreground italic">No bank details on file</p>;
    const fields: { label: string; value: string | null }[] = [
      { label: 'Country', value: bank.country },
      { label: 'Bank', value: bank.bank_name },
      { label: 'Account Holder', value: bank.account_holder_name },
      { label: 'IBAN', value: bank.iban },
      { label: 'SWIFT', value: bank.swift_code },
      { label: 'Account Number', value: bank.account_number },
      { label: 'Routing Number', value: bank.routing_number },
      { label: 'Sort Code', value: bank.sort_code },
      { label: 'IFSC Code', value: bank.ifsc_code },
      { label: 'BSB Number', value: bank.bsb_number },
      { label: 'Branch', value: bank.branch_name },
    ];
    return (
      <div className="space-y-1.5 text-sm">
        {fields.filter(f => f.value).map(f => (
          <div key={f.label} className="flex justify-between">
            <span className="text-muted-foreground">{f.label}</span>
            <span className="font-medium font-mono text-xs">{f.value}</span>
          </div>
        ))}
      </div>
    );
  };

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; className: string }> = {
      pending: { label: 'Pending', className: 'bg-warning/20 text-warning border border-warning/40' },
      approved: { label: 'Paid', className: 'bg-success/20 text-success border border-success/40' },
      rejected: { label: 'Rejected', className: 'bg-destructive/20 text-destructive border border-destructive/40' },
    };
    const cfg = map[status] ?? { label: status, className: '' };
    return <Badge className={cfg.className}>{cfg.label}</Badge>;
  };

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-muted/50">
          {statusTabConfig.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-2">
              {tab.label}
              {counts[tab.value as keyof typeof counts] > 0 && (
                <Badge variant="secondary" className="h-5 min-w-[20px] px-1.5 text-[10px]">
                  {counts[tab.value as keyof typeof counts]}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {statusTabConfig.map(tab => (
          <TabsContent key={tab.value} value={tab.value} className="space-y-3 mt-4">
            {filtered.length === 0 ? (
              <Card className="glass-card">
                <CardContent className="py-12 text-center">
                  <Coins className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No {tab.label.toLowerCase()} payout requests</p>
                </CardContent>
              </Card>
            ) : (
              filtered.map((payout) => (
                <Card key={payout.id} className={`glass-card ${payout.status === 'pending' ? 'border-warning/30' : ''}`}>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="font-medium">
                          {payout.profile?.display_name ?? payout.profile?.username ?? 'Unknown User'}
                        </p>
                        <p className="text-sm font-display text-primary">{payout.amount} AED</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(payout.created_at), 'MMM d, yyyy h:mm a')}
                        </p>
                        {payout.rejection_reason && (
                          <p className="text-xs text-destructive">Reason: {payout.rejection_reason}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {statusBadge(payout.status)}
                        <Button variant="outline" size="sm" onClick={() => { setSelectedPayout(payout); setRejectionReason(''); }}>
                          {payout.status === 'pending' ? 'Review' : 'View'}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={!!selectedPayout} onOpenChange={(open) => !open && setSelectedPayout(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {selectedPayout?.status === 'pending' ? 'Review Payout Request' : 'Payout Details'}
            </DialogTitle>
          </DialogHeader>
          {selectedPayout && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-muted/50 space-y-2">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">User</p>
                    <p className="font-medium">{selectedPayout.profile?.display_name ?? selectedPayout.profile?.username}</p>
                  </div>
                  {statusBadge(selectedPayout.status)}
                </div>
                <p className="text-sm text-muted-foreground mt-2">Amount</p>
                <p className="font-display text-2xl text-primary">{selectedPayout.amount} AED</p>
                <p className="text-xs text-muted-foreground">
                  Requested: {format(new Date(selectedPayout.created_at), 'MMM d, yyyy h:mm a')}
                </p>
                {selectedPayout.reviewed_at && (
                  <p className="text-xs text-muted-foreground">
                    Reviewed: {format(new Date(selectedPayout.reviewed_at), 'MMM d, yyyy h:mm a')}
                  </p>
                )}
                {selectedPayout.rejection_reason && (
                  <p className="text-xs text-destructive">Reason: {selectedPayout.rejection_reason}</p>
                )}
              </div>

              {/* Bank Details */}
              <div className="space-y-2 rounded-lg border border-border/50 bg-muted/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <p className="text-sm font-semibold">Bank Details</p>
                </div>
                {renderBankDetails(selectedPayout.bank)}
              </div>

              {selectedPayout.status === 'pending' && (
                <>
                  <div className="space-y-2">
                    <Label>Rejection Reason (if rejecting)</Label>
                    <Textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Reason for rejection..."
                      rows={2}
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button variant="neon" className="flex-1" onClick={handleMarkPaid} disabled={actionLoading}>
                      {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                      Mark as Paid
                    </Button>
                    <Button variant="destructive" className="flex-1" onClick={handleReject} disabled={actionLoading}>
                      {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                      Reject
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
