import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, ScrollText } from 'lucide-react';
import { RichTextDisplay } from '@/components/ui/RichTextDisplay';

interface PlatformRulesRow {
  title: string;
  rules: string;
}

export function BrightVerseRulesDialog({ trigger }: { trigger?: React.ReactNode } = {}) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rules, setRules] = useState<PlatformRulesRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || rules) return;

    const fetchRules = async () => {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('platform_rules')
        .select('title, rules')
        .eq('key', 'brightverse_rules')
        .maybeSingle();

      if (fetchError) {
        setError('Unable to load BrightVerse rules right now.');
      } else if (data) {
        setRules(data);
      } else {
        setError('BrightVerse rules have not been published yet.');
      }

      setIsLoading(false);
    };

    fetchRules();
  }, [open, rules]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button type="button" variant="outline" size="sm" className="inline-flex">
            <ScrollText className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">BrightVerse Rules</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="flex h-[92vh] max-h-[92vh] min-h-0 w-[calc(100vw-1rem)] max-w-5xl flex-col overflow-hidden border-border/40 bg-background px-0 pb-0 pt-0 sm:h-auto sm:max-h-[90vh] sm:rounded-3xl">
        <DialogHeader className="border-b border-border/40 bg-muted/20 px-5 py-4 sm:px-8 sm:py-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <DialogTitle className="font-display text-2xl leading-tight sm:text-3xl">
                {rules?.title ?? 'BrightVerse Rules'}
              </DialogTitle>
              <DialogDescription className="max-w-2xl text-sm leading-6 sm:text-base">
                Platform-wide rules and conduct guidelines for everyone on BrightVerse.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-4xl px-5 py-5 sm:px-8 sm:py-8">
            {isLoading ? (
              <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading rules...
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-border/50 bg-muted/30 p-5 text-sm leading-7 text-muted-foreground sm:p-6 sm:text-base">
                {error}
              </div>
            ) : (
              <RichTextDisplay
                content={rules?.rules ?? ''}
                className="text-sm leading-7 sm:text-base sm:leading-8"
              />
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
