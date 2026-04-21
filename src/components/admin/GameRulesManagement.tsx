import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { DEFAULT_GAME_RULES, DEFAULT_PLATFORM_RULES, GAME_PLATFORMS, SUPPORTED_GAMES } from '@/lib/gameRuleTemplates';

interface GameRuleTemplateRow {
  game: string;
  platform: string;
  rules: string;
}

interface PlatformRulesRow {
  title: string;
  rules: string;
}

const PLATFORM_RULES_KEY = 'brightverse_rules';
const PLATFORM_RULES_TITLE = 'BrightVerse Rules';

const ALL_TABS = ['BrightVerse Platform Rules', ...SUPPORTED_GAMES] as const;

export function GameRulesManagement() {
  const [rulesByGame, setRulesByGame] = useState<Record<string, string>>({});
  const [platformRules, setPlatformRules] = useState(DEFAULT_PLATFORM_RULES);
  const [isLoading, setIsLoading] = useState(true);
  const [savingGame, setSavingGame] = useState<string | null>(null);
  const [isSavingPlatformRules, setIsSavingPlatformRules] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(ALL_TABS[0]);

  const initialRules = useMemo(
    () => Object.fromEntries(SUPPORTED_GAMES.map((game) => [game, DEFAULT_GAME_RULES[game]])),
    [],
  );

  useEffect(() => {
    const fetchRules = async () => {
      setIsLoading(true);

      const [{ data: gameData, error: gameError }, { data: platformData, error: platformError }] = await Promise.all([
        supabase.from('game_rule_templates').select('game, platform, rules'),
        supabase
          .from('platform_rules')
          .select('title, rules')
          .eq('key', PLATFORM_RULES_KEY)
          .maybeSingle(),
      ]);

      const nextRules = { ...initialRules };
      (gameData as GameRuleTemplateRow[] | null)?.forEach((template) => {
        nextRules[template.game] = template.rules;
      });

      setRulesByGame(nextRules);
      setPlatformRules((platformData as PlatformRulesRow | null)?.rules ?? DEFAULT_PLATFORM_RULES);

      if (gameError) toast.error('Failed to load default game rules');
      if (platformError) toast.error('Failed to load BrightVerse platform rules');

      setIsLoading(false);
    };

    fetchRules();
  }, [initialRules]);

  const handleSave = async (game: string) => {
    setSavingGame(game);

    const { error } = await supabase
      .from('game_rule_templates')
      .upsert(
        {
          game,
          platform: GAME_PLATFORMS[game as keyof typeof GAME_PLATFORMS],
          rules: rulesByGame[game] ?? '',
        },
        { onConflict: 'game' },
      );

    if (error) toast.error('Failed to save default rules');
    else toast.success(`${game} default rules saved`);

    setSavingGame(null);
  };

  const handleSavePlatformRules = async () => {
    setIsSavingPlatformRules(true);

    const { error } = await supabase.from('platform_rules').upsert(
      {
        key: PLATFORM_RULES_KEY,
        title: PLATFORM_RULES_TITLE,
        rules: platformRules,
      },
      { onConflict: 'key' },
    );

    if (error) toast.error('Failed to save BrightVerse platform rules');
    else toast.success('BrightVerse platform rules saved');

    setIsSavingPlatformRules(false);
  };

  const handleReset = (game: string) => {
    setRulesByGame((prev) => ({
      ...prev,
      [game]: DEFAULT_GAME_RULES[game],
    }));
  };

  const handleResetPlatformRules = () => {
    setPlatformRules(DEFAULT_PLATFORM_RULES);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isPlatformTab = activeTab === ALL_TABS[0];

  return (
    <div className="space-y-0">
      {/* Page heading */}
      <h2 className="font-display text-2xl font-bold tracking-wider uppercase mb-4">
        Game Rules
      </h2>

      {/* Inner tabs row */}
      <div className="flex flex-wrap items-center gap-0">
        {ALL_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`
                px-4 py-2 font-display text-xs font-bold tracking-wide transition-colors
                ${isActive
                  ? 'bg-[#101010] text-white border-b-2 border-[#076BDD] rounded-t-[5px]'
                  : 'bg-transparent text-muted-foreground hover:text-white'
                }
              `}
            >
              {tab}
            </button>
          );
        })}
      </div>
      {/* White divider */}
      <div className="w-full" style={{ height: '2px', background: '#FFFFFF' }} />

      {/* Tab content */}
      <div
        className="mt-6 border border-white/20 rounded-[10px] p-[20px]"
        style={{
          background: 'linear-gradient(180deg, rgba(7,107,221,0.08) 0%, rgba(7,107,221,0.02) 100%)',
          backdropFilter: 'blur(2px)',
        }}
      >
        {isPlatformTab ? (
          <div className="space-y-4">
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-lg font-bold uppercase tracking-wide">
                BrightVerse Platform Rules
              </h3>
              <p className="text-sm text-muted-foreground">
                This text is shown to all users from the BrightVerse Rules button in the top header.
              </p>
            </div>

            <RichTextEditor
              value={platformRules}
              onChange={(html) => setPlatformRules(html)}
              placeholder="Enter the BrightVerse platform rules shown to all users..."
            />

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={handleResetPlatformRules}>
                Reset
              </Button>
              <Button
                type="button"
                variant="neon"
                size="sm"
                onClick={handleSavePlatformRules}
                disabled={isSavingPlatformRules}
              >
                {isSavingPlatformRules ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save
              </Button>
            </div>
          </div>
        ) : (
          (() => {
            const game = activeTab;
            const isSaving = savingGame === game;
            return (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold uppercase tracking-wide">{game}</h3>
                    <span className="text-xs text-muted-foreground">{GAME_PLATFORMS[game as keyof typeof GAME_PLATFORMS]}</span>
                  </div>
                </div>

                <Label htmlFor={`rules-${game}`} className="text-sm text-muted-foreground">
                  Default rules text
                </Label>
                <RichTextEditor
                  value={rulesByGame[game] ?? ''}
                  onChange={(html) => setRulesByGame((prev) => ({ ...prev, [game]: html }))}
                  placeholder="Enter the default rules that should load for this game..."
                />

                <div className="flex gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => handleReset(game)}>
                    Reset Starter Text
                  </Button>
                  <Button type="button" variant="neon" size="sm" onClick={() => handleSave(game)} disabled={isSaving}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save Rules
                  </Button>
                </div>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
