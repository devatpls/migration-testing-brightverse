import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { CoverCropDialog, type CoverCrops } from '@/components/tournament/CoverCropDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { PlatformLogo } from '@/components/platform/PlatformLogo';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft, Plus, Trophy, Loader2, Gamepad2, Image, Calendar,
  Ticket, Medal, Clock, UserCheck, FileText, Users, Banknote,
} from 'lucide-react';
import { BpIcon } from '@/components/BpIcon';
import { toast } from 'sonner';
import coverFc25 from '@/assets/cover-fc25.webp';
import coverTekken8 from '@/assets/cover-tekken8.webp';
import coverValorant from '@/assets/cover-valorant.webp';
import {
  DEFAULT_GAME_RULES,
  GAME_DEFAULT_DURATION,
  GAME_PLATFORM_OPTIONS,
  GAME_DEFAULT_PLATFORM,
  SUPPORTED_GAMES,
  type TournamentPlatform,
} from '@/lib/gameRuleTemplates';

interface GameRuleTemplateRow {
  game: string;
  rules: string;
}

const DEFAULT_COVERS: Record<string, string> = {
  'EA SPORTS FC™ 25': coverFc25,
  'EA SPORTS FC™ 26': coverFc25,  // coverFc25.webp is actually FC 26 art
  'Tekken 8': coverTekken8,
  'Valorant 1v1': coverValorant,
};

const DEFAULT_COVER_URLS: Record<string, string> = {
  'EA SPORTS FC™ 25': `https://jdhzdcfudsjhwbrhhfbk.supabase.co/storage/v1/object/public/tournament-covers/defaults%2Fcover-fc25-v2.jpg`,
  'EA SPORTS FC™ 26': `https://jdhzdcfudsjhwbrhhfbk.supabase.co/storage/v1/object/public/tournament-covers/defaults%2Fcover-fc25.webp`,
  'Tekken 8': `https://jdhzdcfudsjhwbrhhfbk.supabase.co/storage/v1/object/public/tournament-covers/defaults%2Fcover-tekken8.png`,
  'Valorant 1v1': `https://jdhzdcfudsjhwbrhhfbk.supabase.co/storage/v1/object/public/tournament-covers/defaults%2Fcover-valorant.jpg`,
};

const defaultForm = {
  name: '',
  game: 'EA SPORTS FC™ 25' as string,
  platform: 'PlayStation' as TournamentPlatform,
  description: '',
  rules: '',
  max_participants: 16,
  start_date: '',
  start_time: '18:00',
  match_duration_minutes: 40,
  result_submission_minutes: 30,
  check_in_minutes: 30,
  entry_fee_type: 'free' as 'free' | 'paid',
  entry_fee_points: 0,
  entry_fee_aed: 0,
  reward_type: 'none' as 'none' | 'points' | 'aed' | 'both',
  points_per_match_win: 10,
  points_per_tournament_win: 100,
  prize_1st_points: 0,
  prize_1st_aed: 0,
  prize_2nd_points: 0,
  prize_2nd_aed: 0,
  prize_3rd_points: 0,
  prize_3rd_aed: 0,
};

export default function CreateTournament() {
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultForm);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [defaultRulesByGame, setDefaultRulesByGame] = useState<Record<string, string>>({});
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [coverCrops, setCoverCrops] = useState<CoverCrops | null>(null);
  const [isLoadingRules, setIsLoadingRules] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      navigate('/');
    }
  }, [authLoading, isAdmin, navigate]);

  useEffect(() => {
    fetchGameRuleTemplates();
  }, []);

  const fetchGameRuleTemplates = async () => {
    setIsLoadingRules(true);
    const { data, error } = await supabase
      .from('game_rule_templates')
      .select('game, rules');

    const nextRules = { ...DEFAULT_GAME_RULES } as Record<string, string>;
    if (!error) {
      (data as GameRuleTemplateRow[] | null)?.forEach((t) => {
        nextRules[t.game] = t.rules;
      });
    }
    setDefaultRulesByGame(nextRules);
    setIsLoadingRules(false);
  };

  const set = (key: keyof typeof defaultForm, val: string | number) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const handleGameChange = (game: string) => {
    setForm(prev => ({
      ...prev,
      game,
      platform: GAME_DEFAULT_PLATFORM[game as keyof typeof GAME_DEFAULT_PLATFORM] ?? 'PlayStation',
      match_duration_minutes: GAME_DEFAULT_DURATION[game as keyof typeof GAME_DEFAULT_DURATION] ?? 30,
    }));
  };

  const handleLoadDefaultRules = () => {
    set('rules', defaultRulesByGame[form.game] ?? DEFAULT_GAME_RULES[form.game as keyof typeof DEFAULT_GAME_RULES] ?? '');
  };

  const handleCreate = async () => {
    if (!user || !form.name || !form.game) {
      toast.error('Name and game are required');
      return;
    }

    const rt = form.reward_type;
    if (rt !== 'none') {
      const showPts = rt === 'points' || rt === 'both';
      const showAed = rt === 'aed' || rt === 'both';
      if (
        (showPts && form.prize_2nd_points >= form.prize_1st_points && form.prize_1st_points > 0) ||
        (showAed && form.prize_2nd_aed >= form.prize_1st_aed && form.prize_1st_aed > 0)
      ) {
        toast.error('2nd place prize must be less than 1st place prize');
        return;
      }
      if (
        (showPts && form.prize_3rd_points / 2 > form.prize_2nd_points && form.prize_2nd_points > 0) ||
        (showAed && form.prize_3rd_aed / 2 > form.prize_2nd_aed && form.prize_2nd_aed > 0)
      ) {
        toast.error('3rd–4th place prize per player must not exceed 2nd place prize');
        return;
      }
    }

    if (form.description.length < 20) {
      toast.error('Description must be at least 20 characters');
      return;
    }

    setIsCreating(true);
    try {
      let coverImageUrl: string | null = DEFAULT_COVER_URLS[form.game] || null;

      if (coverFile) {
        const fileExt = coverFile.name.split('.').pop();
        const filePath = `${crypto.randomUUID()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('tournament-covers')
          .upload(filePath, coverFile);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage
          .from('tournament-covers')
          .getPublicUrl(filePath);
        coverImageUrl = urlData.publicUrl;
      }

      // Upload cropped images if available
      let coverCropsJson: Record<string, string> | null = null;
      if (coverCrops) {
        coverCropsJson = { ...coverCrops };
      }

      let startDateIso: string | null = null;
      if (form.start_date) {
        const dt = new Date(`${form.start_date}T${form.start_time || '00:00'}`);
        startDateIso = dt.toISOString();
      }

      const { data: created, error } = await supabase
        .from('tournaments')
        .insert({
          name: form.name,
          game: form.game,
          platform: form.platform,
          description: form.description,
          rules: form.rules || null,
          tournament_type: 'single_elimination' as const,
          max_participants: form.max_participants,
          start_date: startDateIso,
          match_duration_minutes: form.match_duration_minutes,
          result_submission_minutes: form.result_submission_minutes,
          check_in_minutes: form.check_in_minutes,
          entry_fee_points: form.entry_fee_type === 'paid' ? (form.entry_fee_points || 0) : 0,
          entry_fee_aed: form.entry_fee_type === 'paid' ? (form.entry_fee_aed || 0) : 0,
          points_per_match_win: form.points_per_match_win,
          points_per_tournament_win: form.points_per_tournament_win,
          prize_1st_points: form.prize_1st_points || 0,
          prize_1st_aed: form.prize_1st_aed || 0,
          prize_2nd_points: form.prize_2nd_points || 0,
          prize_2nd_aed: form.prize_2nd_aed || 0,
          prize_3rd_points: form.prize_3rd_points || 0,
          prize_3rd_aed: form.prize_3rd_aed || 0,
          cover_image_url: coverImageUrl,
          cover_crops: coverCropsJson,
          status: 'draft' as const,
          created_by: user.id,
        })
        .select('id')
        .single();

      if (error) throw error;

      if (created) {
        await supabase.from('tournament_history').insert({
          tournament_id: created.id,
          action: 'CREATED',
          performed_by: user.id,
          metadata: { name: form.name, game: form.game },
        });
      }

      toast.success('Tournament created!');
      navigate('/admin');
    } catch (error: unknown) {
      toast.error((error as Error).message || 'Failed to create tournament');
    } finally {
      setIsCreating(false);
    }
  };

  if (authLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const previewSrc = coverPreview || DEFAULT_COVERS[form.game];
  const rt = form.reward_type;
  const showPts = rt === 'points' || rt === 'both';
  const showAed = rt === 'aed' || rt === 'both';

  const ptsErr2nd = showPts && form.prize_2nd_points > form.prize_1st_points;
  const ptsErr3rd = showPts && form.prize_3rd_points / 2 > form.prize_2nd_points;
  const aedErr2nd = showAed && form.prize_2nd_aed > form.prize_1st_aed;
  const aedErr3rd = showAed && form.prize_3rd_aed / 2 > form.prize_2nd_aed;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Admin
            </Link>
          </Button>
          <h1 className="font-display text-2xl font-bold">Create New Tournament</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Section 1 — Game & Format */}
          <Card className="glass-card">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-display">
                <Gamepad2 className="h-5 w-5 text-primary" />
                Game & Format
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Game *</Label>
                <Select value={form.game} onValueChange={handleGameChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_GAMES.map(g => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Platform</Label>
                {(() => {
                  const opts = GAME_PLATFORM_OPTIONS[form.game as keyof typeof GAME_PLATFORM_OPTIONS] ?? ['PlayStation'];
                  if (opts.length <= 1) {
                    return (
                      <div className="flex items-center rounded-md border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                        <PlatformLogo platform={form.platform} size="lg" />
                        <span className="ml-2">{form.platform}</span>
                      </div>
                    );
                  }
                  return (
                    <Select
                      value={form.platform}
                      onValueChange={(val) => set('platform', val as TournamentPlatform)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {opts.map((p) => (
                          <SelectItem key={p} value={p}>
                            <span className="flex items-center gap-2">
                              <PlatformLogo platform={p} size="md" />
                              <span>{p === 'Crossplatform' ? 'Crossplatform (PC + PlayStation + Xbox)' : p}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  );
                })()}
              </div>

              <div className="space-y-2">
                <Label>Tournament Format</Label>
                <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/50 border border-border text-sm text-muted-foreground">
                  <Trophy className="h-4 w-4 text-primary" />
                  Single Elimination
                </div>
              </div>

              <div className="space-y-2">
                <Label>Max Participants</Label>
                <Select
                  value={String(form.max_participants)}
                  onValueChange={(val) => set('max_participants', parseInt(val))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[4, 8, 16, 32].map(n => (
                      <SelectItem key={n} value={String(n)}>{n} Players</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Section 2 — Cover Image */}
          <Card className="glass-card">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-display">
                <Image className="h-5 w-5 text-primary" />
                Cover Image
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {previewSrc && (
                <div className="relative">
                  <img
                    src={previewSrc}
                    alt="Cover preview"
                    className="w-full h-40 rounded-lg object-contain bg-black/40"
                  />
                  <span className="absolute top-2 left-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-background/80 text-muted-foreground">
                    {coverPreview ? 'Custom' : 'Default'}
                  </span>
                  {coverCrops && (
                    <span className="absolute top-2 right-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary/80 text-primary-foreground">
                      Cropped ✓
                    </span>
                  )}
                </div>
              )}
              <div className="space-y-2">
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 2 * 1024 * 1024) {
                        toast.error('Image must be under 2MB');
                        return;
                      }
                      setCoverFile(file);
                      setCoverPreview(URL.createObjectURL(file));
                      setCoverCrops(null);
                    }
                  }}
                />
                <div className="flex gap-2">
                  {coverPreview && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCoverFile(null);
                        setCoverPreview(null);
                        setCoverCrops(null);
                      }}
                    >
                      Remove custom image
                    </Button>
                  )}
                  {previewSrc && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCropDialogOpen(true)}
                    >
                      {coverCrops ? 'Re-crop Sections' : 'Crop for Sections'}
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Upload a custom image or crop the default cover for consistent display across cards, banners, and detail pages.
                </p>
              </div>

              {/* Crop Dialog */}
              {previewSrc && (
                <CoverCropDialog
                  open={cropDialogOpen}
                  imageSrc={previewSrc}
                  onComplete={async (blobs) => {
                    setCropDialogOpen(false);
                    try {
                      const urls: Record<string, string> = {};
                      const id = crypto.randomUUID();
                      for (const [key, blob] of Object.entries(blobs)) {
                        const path = `crops/${id}-${key}.webp`;
                        const { error } = await supabase.storage
                          .from('tournament-covers')
                          .upload(path, blob);
                        if (error) throw error;
                        const { data } = supabase.storage
                          .from('tournament-covers')
                          .getPublicUrl(path);
                        urls[key] = data.publicUrl;
                      }
                      setCoverCrops(urls as unknown as CoverCrops);
                      toast.success('Cover crops saved!');
                    } catch (err) {
                      toast.error('Failed to upload cropped images');
                    }
                  }}
                  onCancel={() => setCropDialogOpen(false)}
                />
              )}
            </CardContent>
          </Card>

          {/* Section 3 — Schedule */}
          <Card className="glass-card">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-display">
                <Calendar className="h-5 w-5 text-primary" />
                Schedule
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Start Date</Label>
                  <Input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => set('start_date', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Start Time</Label>
                  <Input
                    type="time"
                    value={form.start_time}
                    onChange={(e) => set('start_time', e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Match duration (minutes per round)
                </Label>
                <Input
                  type="number"
                  min="5"
                  value={form.match_duration_minutes}
                  onChange={(e) => set('match_duration_minutes', parseInt(e.target.value) || 30)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Result submission deadline (minutes after match)
                </Label>
                <Input
                  type="number"
                  min="5"
                  value={form.result_submission_minutes}
                  onChange={(e) => set('result_submission_minutes', parseInt(e.target.value) || 30)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <UserCheck className="h-3.5 w-3.5" />
                  Check-in window (minutes before start)
                </Label>
                <Input
                  type="number"
                  min="5"
                  value={form.check_in_minutes}
                  onChange={(e) => set('check_in_minutes', parseInt(e.target.value) || 30)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Section 4 — Entry Fee */}
          <Card className="glass-card">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-display">
                <Ticket className="h-5 w-5 text-primary" />
                Entry Fee
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={form.entry_fee_type === 'free' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setForm(prev => ({ ...prev, entry_fee_type: 'free' as const, entry_fee_points: 0, entry_fee_aed: 0 }))}
                >
                  Free
                </Button>
                <Button
                  type="button"
                  variant={form.entry_fee_type === 'paid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setForm(prev => ({ ...prev, entry_fee_type: 'paid' as const }))}
                >
                  Paid
                </Button>
              </div>
              {form.entry_fee_type === 'paid' && (
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Set entry fee in BP, AED, or both</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                      <Input
                        type="number" min="0"
                        value={form.entry_fee_points}
                        onChange={(e) => set('entry_fee_points', parseInt(e.target.value) || 0)}
                        placeholder="BP"
                        className="pl-8"
                      />
                    </div>
                    <div className="relative">
<Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-success" />
                      <Input
                        type="number" min="0"
                        value={form.entry_fee_aed}
                        onChange={(e) => set('entry_fee_aed', parseInt(e.target.value) || 0)}
                        placeholder="AED"
                        className="pl-8"
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 5 — Rewards & Prizes (full width) */}
          <Card className="glass-card lg:col-span-2">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-display">
                <Medal className="h-5 w-5 text-primary" />
                Rewards & Prizes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {([
                  { value: 'none', label: 'No Reward' },
                  { value: 'points', label: 'BP' },
                  { value: 'aed', label: 'AED' },
                  { value: 'both', label: 'BP + AED' },
                ] as const).map(opt => (
                  <Button
                    key={opt.value}
                    type="button"
                    variant={form.reward_type === opt.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setForm(prev => ({
                      ...prev,
                      reward_type: opt.value,
                      ...(opt.value === 'none' ? { prize_1st_points: 0, prize_1st_aed: 0, prize_2nd_points: 0, prize_2nd_aed: 0, prize_3rd_points: 0, prize_3rd_aed: 0 } : {}),
                      ...(opt.value === 'points' ? { prize_1st_aed: 0, prize_2nd_aed: 0, prize_3rd_aed: 0 } : {}),
                      ...(opt.value === 'aed' ? { prize_1st_points: 0, prize_2nd_points: 0, prize_3rd_points: 0 } : {}),
                    }))}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>

              {rt !== 'none' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* 1st Place */}
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">🥇 1st Place (Champion)</Label>
                    {showPts && (
                      <div className="relative">
                        <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                        <Input type="number" min="0" value={form.prize_1st_points} onChange={(e) => set('prize_1st_points', parseInt(e.target.value) || 0)} placeholder="BP" className="pl-8" />
                      </div>
                    )}
                    {showAed && (
                      <div className="relative">
                        <Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-success" />
                        <Input type="number" min="0" value={form.prize_1st_aed} onChange={(e) => set('prize_1st_aed', parseInt(e.target.value) || 0)} placeholder="AED" className="pl-8" />
                      </div>
                    )}
                  </div>

                  {/* 2nd Place */}
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">🥈 2nd Place (Runner-Up)</Label>
                    {showPts && (
                      <div className="relative">
                        <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                        <Input type="number" min="0" value={form.prize_2nd_points} onChange={(e) => set('prize_2nd_points', parseInt(e.target.value) || 0)} placeholder="BP" className={`pl-8 ${ptsErr2nd ? 'border-destructive' : ''}`} />
                      </div>
                    )}
                    {showAed && (
                      <div className="relative">
                        <Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-success" />
                        <Input type="number" min="0" value={form.prize_2nd_aed} onChange={(e) => set('prize_2nd_aed', parseInt(e.target.value) || 0)} placeholder="AED" className={`pl-8 ${aedErr2nd ? 'border-destructive' : ''}`} />
                      </div>
                    )}
                    {(ptsErr2nd || aedErr2nd) && (
                      <p className="text-xs text-destructive">Cannot exceed 1st place</p>
                    )}
                  </div>

                  {/* 3rd Place */}
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">🥉 3rd–4th Place (split)</Label>
                    {showPts && (
                      <div className="relative">
                        <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                        <Input type="number" min="0" value={form.prize_3rd_points} onChange={(e) => set('prize_3rd_points', parseInt(e.target.value) || 0)} placeholder="Total BP" className={`pl-8 ${ptsErr3rd ? 'border-destructive' : ''}`} />
                      </div>
                    )}
                    {showAed && (
                      <div className="relative">
                        <Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-success" />
                        <Input type="number" min="0" value={form.prize_3rd_aed} onChange={(e) => set('prize_3rd_aed', parseInt(e.target.value) || 0)} placeholder="Total AED" className={`pl-8 ${aedErr3rd ? 'border-destructive' : ''}`} />
                      </div>
                    )}
                    {(ptsErr3rd || aedErr3rd) && (
                      <p className="text-xs text-destructive">Cannot exceed 2nd place</p>
                    )}
                    {(form.prize_3rd_points > 0 || form.prize_3rd_aed > 0) && (
                      <p className="text-xs text-muted-foreground">
                        Each semi-finalist receives:
                        {showPts && form.prize_3rd_points > 0 && ` ${Math.floor(form.prize_3rd_points / 2)} BP`}
                        {showPts && showAed && form.prize_3rd_points > 0 && form.prize_3rd_aed > 0 && ' +'}
                        {showAed && form.prize_3rd_aed > 0 && ` ${Math.floor(form.prize_3rd_aed / 2)} AED`}
                      </p>
                    )}
                  </div>
                </div>
              )}

            </CardContent>
          </Card>

          {/* Section 6 — Details (full width) */}
          <Card className="glass-card lg:col-span-2">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-display">
                <FileText className="h-5 w-5 text-primary" />
                Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Tournament Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="e.g. BrightVerse FC25 Cup #1"
                />
              </div>
              <div className="space-y-2">
                <Label>Description <span className="text-destructive">*</span></Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => {
                    if (e.target.value.length <= 80) set('description', e.target.value);
                  }}
                  placeholder="Short tournament description (20–80 characters)..."
                  rows={3}
                  maxLength={80}
                />
                <div className="flex items-center justify-between text-xs">
                  <span className={form.description.length < 20 ? 'text-destructive' : 'text-muted-foreground'}>
                    {form.description.length < 20 ? `Min 20 characters required` : 'Looks good'}
                  </span>
                  <span className="text-muted-foreground">{form.description.length}/80</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <Label>Rules</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleLoadDefaultRules}
                    disabled={isLoadingRules}
                  >
                    {isLoadingRules ? 'Loading…' : 'Load Default Rules'}
                  </Button>
                </div>
                <RichTextEditor
                  value={form.rules}
                  onChange={(html) => set('rules', html)}
                  placeholder="Tournament rules..."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sticky Create Button */}
        <div className="sticky bottom-4 z-10 flex justify-end">
          <Button
            onClick={handleCreate}
            disabled={isCreating}
            variant="neon"
            size="lg"
            className="shadow-lg shadow-primary/20"
          >
            {isCreating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Create Tournament
              </>
            )}
          </Button>
        </div>
      </div>
    </Layout>
  );
}
