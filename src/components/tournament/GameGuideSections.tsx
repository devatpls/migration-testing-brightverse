import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';

import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PlatformLogo } from '@/components/platform/PlatformLogo';
import { cn } from '@/lib/utils';
import type { GameGuide } from '@/components/tournament/gameGuideConfig';
import { Image as ImageIcon, Info, Settings, ShieldCheck, ZoomIn } from 'lucide-react';

interface GameGuideSectionsProps {
  guide: GameGuide | null;
  game: string;
  compact?: boolean;
}

const sectionTone: Record<string, string> = {
  addFriend: 'border-primary/30 bg-primary/5',
  hostMatch: 'border-secondary/30 bg-secondary/5',
  joinMatch: 'border-success/30 bg-success/5',
};

export function GameGuideSections({ guide, game, compact = false }: GameGuideSectionsProps) {
  const [expandedImage, setExpandedImage] = useState<{ src: string; alt: string } | null>(null);
  if (!guide) {
    return (
      <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
        <p className="text-sm text-muted-foreground italic">
          No specific walkthrough is available for {game} yet. Ask players to add each other first, follow the tournament rules for setup, and join the correct invite or room.
        </p>
      </div>
    );
  }

  const PlatformIcon = guide.icon;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border/60 bg-card/70 p-4 shadow-card">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-full border border-primary/30 bg-primary/10 p-2 text-primary">
            <PlatformIcon className="h-4 w-4" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm tracking-wide text-foreground">
                {game} walkthrough
              </h3>
              <span className="inline-flex items-center rounded-md border border-border/60 bg-muted/20 px-2.5 py-1">
                <PlatformLogo platform={guide.platform} size="md" />
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{guide.intro}</p>
          </div>
        </div>
      </div>

      {guide.ruleHighlights?.length ? (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 p-4">
          <div className="mb-3 flex items-center gap-2 text-warning">
            <ShieldCheck className="h-4 w-4" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em]">Rule reminder</p>
          </div>
          <ol className="space-y-2.5">
            {guide.ruleHighlights.map((item, idx) => (
              <li key={item} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warning/20 text-xs font-bold text-warning">
                  {idx + 1}
                </span>
                <span className="text-sm leading-relaxed text-foreground/90 pt-0.5">{item}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <div className="pr-1">
        <div className="space-y-4">
          {guide.sections.map((section) => (
            <section key={section.id} className={cn('rounded-2xl border p-4', sectionTone[section.id])}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      {section.title}
                    </p>
                    {section.badge ? (
                      <Badge variant="outline" className="border-border/60 bg-background/40 text-foreground">
                        {section.badge}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground">{section.description}</p>
                </div>
              </div>

              {section.ruleReminder ? (
                <div className="mb-4 rounded-xl border border-accent/30 bg-accent/10 p-3">
                  <div className="mb-1 flex items-center gap-2 text-accent">
                    <Info className="h-4 w-4" />
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                      Host setup reminder
                    </p>
                  </div>
                  <p className="text-sm text-foreground/90">{section.ruleReminder}</p>
                </div>
              ) : null}

              {section.roomSettings?.length ? (
                <div className="mb-4 rounded-xl border border-border/60 bg-background/50 p-3">
                  <div className="mb-2.5 flex items-center gap-2 text-foreground">
                    <Settings className="h-4 w-4 text-muted-foreground" />
                    <p className="text-xs font-semibold uppercase tracking-[0.18em]">Room Settings</p>
                  </div>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                    {section.roomSettings.map((s) => (
                      <div key={s.label} className="flex items-baseline justify-between gap-2">
                        <span className="text-xs text-muted-foreground">{s.label}</span>
                        <span className="text-sm font-medium text-foreground">{s.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {section.videoSrc ? (
                <div className="overflow-hidden rounded-xl border border-border/50">
                  <AspectRatio ratio={16 / 9}>
                    <TrimmedVideo
                      src={section.videoSrc}
                      startTime={section.startTime ?? 0}
                      endTime={section.endTime}
                    />
                  </AspectRatio>
                </div>
              ) : section.youtubeUrl ? (
                <div className="overflow-hidden rounded-xl border border-border/50">
                  <AspectRatio ratio={16 / 9}>
                    <iframe
                      src={`${section.youtubeUrl}?controls=0${section.startTime ? `&start=${section.startTime}` : ''}`}
                      title={section.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                      className="h-full w-full"
                    />
                  </AspectRatio>
                </div>
              ) : section.steps.length > 0 ? (
                <div className="space-y-4">
                  {section.steps.map((step, index) => (
                    <div key={step.title} className="rounded-xl border border-border/50 bg-background/40 p-3 sm:p-4">
                      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_220px] lg:items-start">
                        <div>
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-warning/20 text-xs font-bold text-warning">
                              {index + 1}
                            </div>
                            <h4 className="font-body text-base font-semibold text-foreground">{step.title}</h4>
                            {step.badge ? (
                              <Badge variant="outline" className="border-border/60 bg-muted/30 text-muted-foreground">
                                {step.badge}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-dashed border-border/70 bg-muted/20">
                          <AspectRatio ratio={16 / 10}>
                            {step.image ? (
                              <button
                                type="button"
                                className="group relative h-full w-full cursor-zoom-in"
                                onClick={() => setExpandedImage({ src: step.image!, alt: step.imageAlt })}
                              >
                                <img
                                  src={step.image}
                                  alt={step.imageAlt}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                                  <ZoomIn className="h-6 w-6 text-white opacity-0 transition-opacity group-hover:opacity-100" />
                                </div>
                              </button>
                            ) : (
                              <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-dark p-4 text-center">
                                <div className="rounded-full border border-border/60 bg-background/50 p-2 text-muted-foreground">
                                  <ImageIcon className="h-5 w-5" />
                                </div>
                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-foreground">
                                  {step.imagePlaceholderLabel}
                                </p>
                                <p className="text-xs text-muted-foreground">Replace with your actual step screenshot later.</p>
                              </div>
                            )}
                          </AspectRatio>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          ))}

          {guide.notes?.length ? (
            <div className="rounded-2xl border border-border/60 bg-muted/20 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Extra notes
              </p>
              <ul className="space-y-1.5">
                {guide.notes.map((note) => (
                  <li key={note} className="text-sm text-muted-foreground">
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <Dialog open={!!expandedImage} onOpenChange={() => setExpandedImage(null)}>
        <DialogContent className="max-w-3xl border-none bg-transparent p-0 shadow-none [&>button]:text-white">
          {expandedImage && (
            <img
              src={expandedImage.src}
              alt={expandedImage.alt}
              className="h-auto max-h-[85vh] w-full rounded-xl object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface TrimmedVideoProps {
  src: string;
  startTime: number;
  endTime?: number;
}

function TrimmedVideo({ src, startTime, endTime }: TrimmedVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const initializedRef = useRef(false);

  const handleLoadedMetadata = () => {
    const v = ref.current;
    if (!v) return;
    if (startTime > 0 && !initializedRef.current) {
      try {
        v.currentTime = startTime;
      } catch {
        // ignore — some browsers reject seeks before metadata is fully ready
      }
      initializedRef.current = true;
    }
  };

  const handleTimeUpdate = () => {
    const v = ref.current;
    if (!v) return;
    if (endTime !== undefined && v.currentTime >= endTime) {
      v.pause();
      v.currentTime = endTime;
    }
  };

  const handleSeeked = () => {
    const v = ref.current;
    if (!v) return;
    if (v.currentTime < startTime - 0.1) {
      v.currentTime = startTime;
    } else if (endTime !== undefined && v.currentTime > endTime) {
      v.currentTime = endTime;
      v.pause();
    }
  };

  return (
    <video
      ref={ref}
      src={src}
      controls
      playsInline
      preload="metadata"
      className="h-full w-full rounded-lg bg-black"
      onLoadedMetadata={handleLoadedMetadata}
      onTimeUpdate={handleTimeUpdate}
      onSeeked={handleSeeked}
    />
  );
}
