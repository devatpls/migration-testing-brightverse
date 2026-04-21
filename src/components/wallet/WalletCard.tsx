import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Wallet, ArrowDownToLine, ArrowUpFromLine, Loader2, Coins,
  Trophy, Banknote, Info, Pencil, Building2, ChevronRight
} from 'lucide-react';
import { BpIcon } from '@/components/BpIcon';
import { CircularGauge } from './CircularGauge';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { getCountryBankConfig, COUNTRIES, type BankFieldConfig } from './countryBankConfig';

interface WalletData {
  balance: number;
  total_earned: number;
  total_claimed: number;
  xp: number;
}

interface Transaction {
  id: string;
  amount: number;
  type: string;
  description: string | null;
  created_at: string;
}

interface PayoutRequest {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  rejection_reason: string | null;
}

interface BankDetails {
  country: string;
  bank_name: string;
  account_holder_name: string;
  iban: string;
  swift_code: string;
  account_number: string;
  routing_number: string;
  sort_code: string;
  ifsc_code: string;
  branch_name: string;
  bsb_number: string;
}

const EMPTY_BANK: BankDetails = {
  country: 'AE', bank_name: '', account_holder_name: '', iban: '', swift_code: '',
  account_number: '', routing_number: '', sort_code: '', ifsc_code: '', branch_name: '', bsb_number: '',
};

const bpTypeLabels: Record<string, string> = {
  match_win: 'Match Win',
  tournament_win: 'Tournament Win',
  tournament_refund: 'Tournament Refund',
  admin_adjustment: 'Admin Adjustment',
  shop_redemption: 'Shop Redemption',
  admin_bp_credit: 'Admin BP Credit',
  participation: 'Participation',
  default_match_win: 'Match Win Bonus',
  participation_bonus: 'Participation Bonus',
  participation_bonus_revoked: 'Participation Bonus Revoked',
  tournament_entry_bp: 'Entry Fee (BP)',
  tournament_placement: 'Placement Reward',
};

const aedTypeLabels: Record<string, string> = {
  tournament_refund_aed: 'AED Refund',
  prize_aed: 'Tournament Prize',
  payout: 'Payout Withdrawal',
  admin_aed_credit: 'Admin AED Credit',
  tournament_entry_aed: 'Entry Fee (AED)',
  entry_fee_refund: 'Entry Fee Refund',
};

const statusColors: Record<string, string> = {
  pending: 'bg-warning/20 text-warning border border-warning/40',
  approved: 'bg-success/20 text-success border border-success/40',
  rejected: 'bg-destructive/20 text-destructive border border-destructive/40',
};

const BP_TYPES = ['match_win', 'tournament_win', 'tournament_refund', 'admin_adjustment', 'shop_redemption', 'admin_bp_credit', 'participation', 'default_match_win', 'participation_bonus', 'participation_bonus_revoked', 'tournament_entry_bp', 'tournament_placement'];

const PAGE_SIZE = 5;

function PaginationControls({ current, total, onPageChange }: { current: number; total: number; onPageChange: (p: number) => void }) {
  return (
    <div className="flex items-center justify-center gap-2 pt-3">
      <button
        onClick={() => onPageChange(Math.max(1, current - 1))}
        disabled={current <= 1}
        className="flex items-center justify-center w-8 h-8 rounded-md border border-white/10 bg-white/5 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
      </button>
      {Array.from({ length: total }, (_, i) => i + 1).map(page => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          className={`flex items-center justify-center w-8 h-8 rounded-md text-xs font-display transition-colors ${
            page === current
              ? 'bg-[#076BDD] text-white border border-[#076BDD]'
              : 'border border-white/10 bg-white/5 text-white hover:bg-white/10'
          }`}
        >
          {page}
        </button>
      ))}
      <button
        onClick={() => onPageChange(Math.min(total, current + 1))}
        disabled={current >= total}
        className="flex items-center justify-center w-8 h-8 rounded-md border border-white/10 bg-white/5 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
      </button>
    </div>
  );
}

/* ── Shared gradient panel wrapper (matches Profile page) ── */
function GradientPanel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="w-full rounded-[10px] p-[10px]"
      style={{
        background: 'linear-gradient(0deg, rgba(0,0,0,0.2) 0%, rgba(7,107,221,0.2) 100%), rgba(0,0,0,0.1)',
        backdropFilter: 'blur(2px)',
      }}
    >
      <div className="rounded-[10px] p-[20px]" style={{ background: 'rgba(0,0,0,0.2)' }}>
        {children}
      </div>
    </div>
  );
}

export function WalletCard() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [claimAmount, setClaimAmount] = useState('');
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [bpPage, setBpPage] = useState(1);
  const [aedTxPage, setAedTxPage] = useState(1);
  const [payoutPage, setPayoutPage] = useState(1);

  // Bank details state
  const [savedBank, setSavedBank] = useState<BankDetails | null>(null);
  const [bankForm, setBankForm] = useState<BankDetails>(EMPTY_BANK);
  const [isEditingBank, setIsEditingBank] = useState(false);
  const [bankLoading, setBankLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchWalletData();
      fetchBankDetails();
    }
  }, [user]);

  const fetchBankDetails = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('bank_details')
      .select('bank_name, account_holder_name, iban, swift_code, country, account_number, routing_number, sort_code, ifsc_code, branch_name, bsb_number')
      .eq('user_id', user.id)
      .maybeSingle();
    if (data) {
      const details: BankDetails = {
        country: (data as any).country ?? 'AE',
        bank_name: data.bank_name,
        account_holder_name: data.account_holder_name,
        iban: data.iban ?? '',
        swift_code: data.swift_code ?? '',
        account_number: (data as any).account_number ?? '',
        routing_number: (data as any).routing_number ?? '',
        sort_code: (data as any).sort_code ?? '',
        ifsc_code: (data as any).ifsc_code ?? '',
        branch_name: (data as any).branch_name ?? '',
        bsb_number: (data as any).bsb_number ?? '',
      };
      setSavedBank(details);
      setBankForm(details);
    }
  };

  const handleSaveBank = async () => {
    if (!user) return;
    const config = getCountryBankConfig(bankForm.country);
    if (!bankForm.bank_name.trim() || !bankForm.account_holder_name.trim()) {
      toast.error('Please fill in all required bank fields');
      return;
    }
    for (const field of config.required) {
      if (!(bankForm[field.key as keyof BankDetails] as string)?.trim()) {
        toast.error(`Please fill in ${field.label}`);
        return;
      }
    }
    setBankLoading(true);
    try {
      const payload: Record<string, any> = {
        bank_name: bankForm.bank_name.trim(),
        account_holder_name: bankForm.account_holder_name.trim(),
        country: bankForm.country,
        iban: bankForm.iban.trim() || null,
        swift_code: bankForm.swift_code.trim() || null,
        account_number: bankForm.account_number.trim() || null,
        routing_number: bankForm.routing_number.trim() || null,
        sort_code: bankForm.sort_code.trim() || null,
        ifsc_code: bankForm.ifsc_code.trim() || null,
        branch_name: bankForm.branch_name.trim() || null,
        bsb_number: bankForm.bsb_number.trim() || null,
      };
      if (savedBank) {
        const { error } = await supabase
          .from('bank_details')
          .update({ ...payload, updated_at: new Date().toISOString() } as any)
          .eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('bank_details')
          .insert({ ...payload, user_id: user.id } as any);
        if (error) throw error;
      }
      const saved: BankDetails = { ...bankForm };
      Object.keys(saved).forEach(k => {
        if (typeof saved[k as keyof BankDetails] === 'string') {
          (saved as any)[k] = (saved[k as keyof BankDetails] as string).trim();
        }
      });
      setSavedBank(saved);
      setIsEditingBank(false);
      toast.success('Bank details saved!');
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to save bank details');
    } finally {
      setBankLoading(false);
    }
  };

  const fetchWalletData = async () => {
    if (!user) return;
    setIsLoading(true);

    const [walletRes, txRes, payoutRes] = await Promise.all([
      supabase.from('wallets').select('balance, total_earned, total_claimed, xp').eq('user_id', user.id).single(),
      supabase.from('wallet_transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
      supabase.from('payout_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
    ]);

    if (walletRes.data) setWallet(walletRes.data);
    else setWallet({ balance: 0, total_earned: 0, total_claimed: 0, xp: 0 });

    setTransactions(txRes.data ?? []);
    setPayouts(payoutRes.data ?? []);
    setIsLoading(false);
  };

  const getAedBalance = () => {
    const aedTxs = transactions.filter(tx => !BP_TYPES.includes(tx.type));
    const earned = aedTxs.filter(tx => tx.amount > 0).reduce((sum, tx) => sum + tx.amount, 0);
    const paid = payouts.filter(p => p.status === 'approved').reduce((sum, p) => sum + p.amount, 0);
    const pending = payouts.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0);
    return earned - paid - pending;
  };

  const handleClaimPayout = async () => {
    if (!user || !wallet) return;
    const amount = parseInt(claimAmount);
    const currentAedBalance = getAedBalance();
    if (!amount || amount <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    if (amount < 100) {
      toast.error('Minimum withdrawal is 100 AED');
      return;
    }
    if (amount > currentAedBalance) {
      toast.error('Insufficient AED balance');
      return;
    }
    if (!savedBank) {
      toast.error('Please save your bank details first');
      return;
    }

    setIsClaiming(true);
    try {
      const { error } = await supabase.from('payout_requests').insert({
        user_id: user.id,
        amount,
      });
      if (error) throw error;

      toast.success('Payout request submitted for admin approval!');
      setClaimDialogOpen(false);
      setClaimAmount('');
      fetchWalletData();
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to submit payout request');
    } finally {
      setIsClaiming(false);
    }
  };

  const openClaimDialog = () => {
    if (savedBank) {
      setBankForm({ ...savedBank });
      setIsEditingBank(false);
    } else {
      setBankForm(EMPTY_BANK);
      setIsEditingBank(true);
    }
    setClaimDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const bpTransactions = transactions.filter(tx => BP_TYPES.includes(tx.type));
  const aedTransactions = transactions.filter(tx => !BP_TYPES.includes(tx.type));

  const totalAedEarned = aedTransactions
    .filter(tx => tx.amount > 0)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalAedPaid = payouts
    .filter(p => p.status === 'approved')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingPayoutAmount = payouts
    .filter(p => p.status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const aedBalance = totalAedEarned - totalAedPaid - pendingPayoutAmount;

  const currentConfig = getCountryBankConfig(bankForm.country);
  const countryName = COUNTRIES.find(c => c.code === (savedBank?.country ?? bankForm.country))?.name ?? savedBank?.country;

  const renderBankField = (field: BankFieldConfig, required: boolean) => (
    <div key={field.key} className="space-y-1.5">
      <Label className="text-xs">{field.label} {required && <span className="text-destructive">*</span>}</Label>
      <Input
        value={bankForm[field.key as keyof BankDetails] as string}
        onChange={(e) => setBankForm(prev => ({
          ...prev,
          [field.key]: field.uppercase ? e.target.value.toUpperCase() : e.target.value,
        }))}
        placeholder={field.placeholder}
        maxLength={field.maxLength}
        className={field.mono ? 'font-mono' : ''}
      />
    </div>
  );

  const bankDetailsSection = (
    <div className="space-y-3 rounded-lg border border-border/50 bg-muted/30 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-primary" />
          <p className="text-sm font-semibold">Bank Details</p>
        </div>
        {savedBank && !isEditingBank && (
          <Button variant="ghost" size="sm" onClick={() => setIsEditingBank(true)} className="h-7 px-2 text-xs">
            <Pencil className="h-3 w-3 mr-1" /> Edit
          </Button>
        )}
      </div>

      {savedBank && !isEditingBank ? (
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Country</span><span className="font-medium">{countryName}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Bank</span><span className="font-medium">{savedBank.bank_name}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Account Holder</span><span className="font-medium">{savedBank.account_holder_name}</span></div>
          {savedBank.iban && <div className="flex justify-between"><span className="text-muted-foreground">IBAN</span><span className="font-medium font-mono text-xs">{savedBank.iban}</span></div>}
          {savedBank.account_number && <div className="flex justify-between"><span className="text-muted-foreground">Account Number</span><span className="font-medium font-mono text-xs">{savedBank.account_number}</span></div>}
          {savedBank.swift_code && <div className="flex justify-between"><span className="text-muted-foreground">SWIFT</span><span className="font-medium font-mono text-xs">{savedBank.swift_code}</span></div>}
          {savedBank.routing_number && <div className="flex justify-between"><span className="text-muted-foreground">Routing Number</span><span className="font-medium font-mono text-xs">{savedBank.routing_number}</span></div>}
          {savedBank.sort_code && <div className="flex justify-between"><span className="text-muted-foreground">Sort Code</span><span className="font-medium font-mono text-xs">{savedBank.sort_code}</span></div>}
          {savedBank.ifsc_code && <div className="flex justify-between"><span className="text-muted-foreground">IFSC Code</span><span className="font-medium font-mono text-xs">{savedBank.ifsc_code}</span></div>}
          {savedBank.bsb_number && <div className="flex justify-between"><span className="text-muted-foreground">BSB Number</span><span className="font-medium font-mono text-xs">{savedBank.bsb_number}</span></div>}
          {savedBank.branch_name && <div className="flex justify-between"><span className="text-muted-foreground">Branch</span><span className="font-medium">{savedBank.branch_name}</span></div>}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Country <span className="text-destructive">*</span></Label>
            <Select value={bankForm.country} onValueChange={(val) => setBankForm(prev => ({ ...prev, country: val }))}>
              <SelectTrigger><SelectValue placeholder="Select country" /></SelectTrigger>
              <SelectContent>
                {COUNTRIES.map(c => (<SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Bank Name <span className="text-destructive">*</span></Label>
            <Input value={bankForm.bank_name} onChange={(e) => setBankForm(prev => ({ ...prev, bank_name: e.target.value }))} placeholder="e.g. Emirates NBD" maxLength={100} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Account Holder Name <span className="text-destructive">*</span></Label>
            <Input value={bankForm.account_holder_name} onChange={(e) => setBankForm(prev => ({ ...prev, account_holder_name: e.target.value }))} placeholder="Full name as on bank account" maxLength={150} />
          </div>
          {currentConfig.required.map(f => renderBankField(f, true))}
          {currentConfig.optional.map(f => renderBankField(f, false))}
          <Button size="sm" variant="outline" className="w-full" onClick={handleSaveBank} disabled={bankLoading}>
            {bankLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
            {savedBank ? 'Update Bank Details' : 'Save Bank Details'}
          </Button>
        </div>
      )}
    </div>
  );

  // Pagination helpers
  const totalBpPages = Math.max(1, Math.ceil(bpTransactions.length / PAGE_SIZE));
  const paginatedBp = bpTransactions.slice((bpPage - 1) * PAGE_SIZE, bpPage * PAGE_SIZE);

  const totalAedTxPages = Math.max(1, Math.ceil(aedTransactions.length / PAGE_SIZE));
  const paginatedAedTx = aedTransactions.slice((aedTxPage - 1) * PAGE_SIZE, aedTxPage * PAGE_SIZE);

  const totalPayoutPages = Math.max(1, Math.ceil(payouts.length / PAGE_SIZE));
  const paginatedPayouts = payouts.slice((payoutPage - 1) * PAGE_SIZE, payoutPage * PAGE_SIZE);

  return (
    <Tabs defaultValue="bp" className="space-y-6">
      <TabsList className="bg-transparent border-b border-white/10 rounded-none w-full justify-start gap-0 p-0 h-auto">
        <TabsTrigger
          value="bp"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-white bg-transparent text-muted-foreground font-display text-sm tracking-wider px-6 py-3"
        >
          BRIGHTPOINTS
        </TabsTrigger>
        <TabsTrigger
          value="aed"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-white bg-transparent text-muted-foreground font-display text-sm tracking-wider px-6 py-3"
        >
          AED EARNINGS
        </TabsTrigger>
      </TabsList>

      {/* ═══ BP SECTION ═══ */}
      <TabsContent value="bp" className="space-y-6 mt-0">
        {/* Circular gauges */}
        <GradientPanel>
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 py-4">
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <CircularGauge
                    value={wallet?.balance ?? 0}
                    label="BP Available"
                    icon={<Trophy className="h-6 w-6" />}
                    fillRatio={0.7}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>BrightPoints you can spend or convert</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <CircularGauge
                    value={wallet?.total_earned ?? 0}
                    label="Total BP Earned"
                    icon={<ArrowDownToLine className="h-6 w-6" />}
                    fillRatio={0.55}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>Lifetime BrightPoints earned from tournaments</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <CircularGauge
                    value={wallet?.total_claimed ?? 0}
                    label="Total BP Used"
                    icon={<ArrowUpFromLine className="h-6 w-6" />}
                    fillRatio={0.4}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>BrightPoints spent in the shop</TooltipContent>
            </Tooltip>
          </div>

          {/* Info text */}
          <div className="flex items-center justify-center gap-2.5 mt-4 pt-4 border-t border-white/10">
            <Info className="h-4 w-4 text-primary flex-shrink-0" />
            <p className="text-sm text-muted-foreground text-center">
              BP can be used to pay tournament entry fees. Earn BP by <span className="text-foreground font-medium">winning matches</span> and <span className="text-foreground font-medium">tournaments</span>.
            </p>
          </div>
        </GradientPanel>

        {/* BP Transaction History */}
        <GradientPanel>
          <h3 className="font-body font-bold text-xl leading-[26px] text-white uppercase mb-4">
            BP Transaction History
          </h3>
          {bpTransactions.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-muted-foreground mb-3">No BP transactions yet</p>
              <Link to="/tournaments">
                <Button className="bg-[#076BDD] rounded-[5px] font-body font-bold uppercase text-sm px-6">
                  START COMPETING <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {paginatedBp.map((tx) => (
                <div key={tx.id} className="bg-black/50 border border-white/20 rounded-lg py-3 px-4 hover:border-primary/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold font-body">{bpTypeLabels[tx.type] ?? tx.type}</p>
                      {tx.description && <p className="text-xs text-muted-foreground truncate">{tx.description}</p>}
                      <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(tx.created_at), 'MMM d, h:mm a')}</p>
                    </div>
                    <span className={`font-display text-lg flex items-center gap-1 flex-shrink-0 ${tx.amount > 0 ? 'text-success' : 'text-destructive'}`}>
                      {tx.amount > 0 ? '+' : ''}{tx.amount} <BpIcon size={14} />
                    </span>
                  </div>
                </div>
              ))}
              {totalBpPages > 1 && (
                <PaginationControls current={bpPage} total={totalBpPages} onPageChange={setBpPage} />
              )}
            </div>
          )}
        </GradientPanel>
      </TabsContent>

      {/* ═══ AED SECTION ═══ */}
      <TabsContent value="aed" className="space-y-6 mt-0">
        {/* Circular gauges for AED */}
        <GradientPanel>
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12 py-4">
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <CircularGauge
                    value={aedBalance}
                    label="Available to Withdraw"
                    icon={<Wallet className="h-6 w-6" />}
                    fillRatio={0.7}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>AED balance available for payout</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <CircularGauge
                    value={totalAedEarned}
                    label="Total AED Earned"
                    icon={<ArrowDownToLine className="h-6 w-6" />}
                    fillRatio={0.55}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>Lifetime AED earned from tournament prizes</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <CircularGauge
                    value={totalAedPaid}
                    label="Total Payouts Received"
                    icon={<Banknote className="h-6 w-6" />}
                    fillRatio={0.4}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>Total AED successfully withdrawn</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <CircularGauge
                    value={pendingPayoutAmount}
                    label="Pending Requests"
                    icon={<Coins className="h-6 w-6" />}
                    fillRatio={0.25}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>Payout requests being processed</TooltipContent>
            </Tooltip>
          </div>

          {/* Info text */}
          <div className="flex items-center justify-center gap-2.5 mt-4 pt-4 border-t border-white/10">
            <Info className="h-4 w-4 text-warning flex-shrink-0" />
            <p className="text-sm text-muted-foreground text-center">
              Bank withdrawals typically take <span className="text-foreground font-medium">5–7 working days</span> to process. Minimum withdrawal amount is <span className="text-foreground font-medium">100 AED</span>.
            </p>
          </div>
        </GradientPanel>

        {/* Request Payout Button */}
        <Dialog open={claimDialogOpen} onOpenChange={setClaimDialogOpen}>
          <DialogTrigger asChild>
            <Button
              className="bg-[#076BDD] rounded-[5px] font-body font-bold uppercase text-sm px-8"
              disabled={aedBalance <= 0}
              onClick={openClaimDialog}
            >
              <Coins className="h-4 w-4 mr-2" />
              Request Payout
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Request AED Payout</DialogTitle>
              <DialogDescription>
                Available AED balance: <span className="font-semibold text-foreground">{aedBalance} AED</span>. Minimum withdrawal: 100 AED.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Amount (AED)</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="100"
                    max={aedBalance}
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(e.target.value)}
                    placeholder="Min 100 AED"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => setClaimAmount(String(Math.max(aedBalance, 0)))}
                  >
                    Max
                  </Button>
                </div>
              </div>
              {bankDetailsSection}
              <Button
                onClick={() => setConfirmDialogOpen(true)}
                disabled={isClaiming || !savedBank || isEditingBank || !claimAmount}
                className="w-full bg-[#076BDD] rounded-[5px] font-body font-bold uppercase"
              >
                Submit Request
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Confirmation Dialog */}
        <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Confirm Payout Request</DialogTitle>
              <DialogDescription>
                You are about to request a withdrawal of <span className="font-semibold text-foreground">{claimAmount} AED</span> to your saved bank account. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setConfirmDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-[#076BDD] rounded-[5px] font-body font-bold uppercase"
                disabled={isClaiming}
                onClick={async () => {
                  setConfirmDialogOpen(false);
                  await handleClaimPayout();
                }}
              >
                {isClaiming ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Confirm
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Payout Request History */}
        <GradientPanel>
          <h3 className="font-body font-bold text-xl leading-[26px] text-white uppercase mb-4">
            Payout Request History
          </h3>
          {payouts.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">No payout requests yet</p>
          ) : (
            <div className="space-y-2">
              {paginatedPayouts.map((payout) => (
                <div key={payout.id} className="bg-black/50 border border-white/20 rounded-lg py-3 px-4 hover:border-primary/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold font-body">{payout.amount} AED</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(payout.created_at), 'MMM d, yyyy')}</p>
                      {payout.rejection_reason && (
                        <p className="text-xs text-destructive mt-1">{payout.rejection_reason}</p>
                      )}
                    </div>
                    <Badge className={statusColors[payout.status]}>
                      {payout.status === 'approved' ? 'Paid' : payout.status}
                    </Badge>
                  </div>
                </div>
              ))}
              {totalPayoutPages > 1 && (
                <PaginationControls current={payoutPage} total={totalPayoutPages} onPageChange={setPayoutPage} />
              )}
            </div>
          )}
        </GradientPanel>

        {/* AED Transaction History */}
        {aedTransactions.length > 0 && (
          <GradientPanel>
            <h3 className="font-body font-bold text-xl leading-[26px] text-white uppercase mb-4">
              AED Transaction History
            </h3>
            <div className="space-y-2">
              {paginatedAedTx.map((tx) => (
                <div key={tx.id} className="bg-black/50 border border-white/20 rounded-lg py-3 px-4 hover:border-primary/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold font-body">{aedTypeLabels[tx.type] ?? tx.type}</p>
                      {tx.description && <p className="text-xs text-muted-foreground truncate">{tx.description}</p>}
                      <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(tx.created_at), 'MMM d, h:mm a')}</p>
                    </div>
                    <span className={`font-display text-lg flex-shrink-0 ${tx.amount > 0 ? 'text-success' : 'text-destructive'}`}>
                      {tx.amount > 0 ? '+' : ''}{tx.amount} AED
                    </span>
                  </div>
                </div>
              ))}
              {totalAedTxPages > 1 && (
                <PaginationControls current={aedTxPage} total={totalAedTxPages} onPageChange={setAedTxPage} />
              )}
            </div>
          </GradientPanel>
        )}
      </TabsContent>
    </Tabs>
  );
}
