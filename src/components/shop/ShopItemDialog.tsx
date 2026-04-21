import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BpIcon } from '@/components/BpIcon';
import { RichTextDisplay } from '@/components/ui/RichTextDisplay';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Lock, Package, ChevronLeft, ChevronRight } from 'lucide-react';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';
import type { ShopItem } from './ShopItemCard';

interface ShopItemDialogProps {
  item: ShopItem | null;
  open: boolean;
  onClose: () => void;
}

const categoryLabels: Record<string, string> = {
  apparel: 'Apparel',
  gear: 'Gear',
  accessories: 'Accessories',
  digital: 'Digital',
  cosmetic: 'Cosmetic',
  other: 'Other',
};

export function ShopItemDialog({ item, open, onClose }: ShopItemDialogProps) {
  const [imageIndex, setImageIndex] = useState(0);

  if (!item) return null;
  const images = item.image_urls?.length ? item.image_urls : [];
  const soldOut = item.stock !== null && item.stock <= 0;

  const next = () => setImageIndex((i) => (i + 1) % images.length);
  const prev = () => setImageIndex((i) => (i - 1 + images.length) % images.length);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); setImageIndex(0); } }}>
      <DialogContent className="max-w-4xl glass-card border-border/60 p-0 overflow-hidden">
        <div className="grid md:grid-cols-2 gap-0">
          {/* Gallery */}
          <div className="relative bg-muted/30 aspect-square md:aspect-auto md:min-h-[480px]">
            {images.length > 0 ? (
              <>
                <img
                  src={images[imageIndex]}
                  alt={item.name}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                {images.length > 1 && (
                  <>
                    <button
                      onClick={prev}
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/70 hover:bg-background/90 backdrop-blur p-2 rounded-full"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={next}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/70 hover:bg-background/90 backdrop-blur p-2 rounded-full"
                      aria-label="Next image"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {images.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setImageIndex(i)}
                          className={`h-1.5 rounded-full transition-all ${
                            i === imageIndex ? 'w-6 bg-primary' : 'w-1.5 bg-foreground/40'
                          }`}
                          aria-label={`Image ${i + 1}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <img src={bvLogoIcon} alt="" className="h-24 w-24 opacity-30" />
              </div>
            )}
            {soldOut && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
                <div className="rotate-[-8deg] border-2 border-destructive bg-background/80 px-6 py-2 font-display text-2xl tracking-widest text-destructive">
                  SOLD OUT
                </div>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="p-6 flex flex-col">
            <DialogHeader className="space-y-3 text-left">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="border-border/60 text-[10px] uppercase tracking-wider">
                  {categoryLabels[item.category] ?? item.category}
                </Badge>
                {item.is_featured && (
                  <Badge className="bg-primary/20 text-primary border-primary/40 text-[10px] uppercase tracking-wider">
                    Featured
                  </Badge>
                )}
              </div>
              <DialogTitle className="font-display text-2xl tracking-wider text-glow">
                {item.name}
              </DialogTitle>
            </DialogHeader>

            <div className="mt-4 flex items-center justify-between border-y border-border/40 py-4">
              <div className="flex items-center gap-2 font-display font-bold text-primary text-glow">
                <BpIcon size={26} />
                <span className="text-3xl leading-none">{item.cost_points.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Package className="h-4 w-4" />
                <span>{item.stock === null ? 'Unlimited stock' : `${item.stock} in stock`}</span>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto max-h-[260px] pr-2">
              {item.description ? (
                <RichTextDisplay content={item.description} className="text-sm" />
              ) : (
                <p className="text-sm text-muted-foreground">No description provided.</p>
              )}
            </div>

            <div className="mt-6">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className="block">
                      <Button disabled className="w-full font-display tracking-wider" size="lg">
                        <Lock className="h-4 w-4 mr-2" />
                        Redemption Coming Soon
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    Redemption launching soon — keep earning BP!
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
