import { useState, useRef, useCallback } from 'react';
import ReactCrop, { type Crop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Check, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export interface CoverCrops {
  card: string;
  featured: string;
  detail: string;
}

interface CropSection {
  key: keyof CoverCrops;
  label: string;
  aspect: number;
  width: number;
  height: number;
}

const SECTIONS: CropSection[] = [
  { key: 'card', label: 'Card (3:2)', aspect: 3 / 2, width: 510, height: 330 },
  { key: 'featured', label: 'Banner (5:4)', aspect: 5 / 4, width: 1128, height: 896 },
  { key: 'detail', label: 'Detail (~1:1)', aspect: 564 / 517, width: 1128, height: 1034 },
];

function makeCenteredCrop(mediaWidth: number, mediaHeight: number, aspect: number): Crop {
  return centerCrop(
    makeAspectCrop({ unit: '%', width: 80 }, aspect, mediaWidth, mediaHeight),
    mediaWidth,
    mediaHeight,
  );
}

interface CoverCropDialogProps {
  open: boolean;
  imageSrc: string;
  onComplete: (blobs: Record<keyof CoverCrops, Blob>) => void;
  onCancel: () => void;
}

export function CoverCropDialog({ open, imageSrc, onComplete, onCancel }: CoverCropDialogProps) {
  const [activeTab, setActiveTab] = useState<keyof CoverCrops>('card');
  const [crops, setCrops] = useState<Record<keyof CoverCrops, Crop | undefined>>({
    card: undefined,
    featured: undefined,
    detail: undefined,
  });
  const [touched, setTouched] = useState<Record<keyof CoverCrops, boolean>>({
    card: false,
    featured: false,
    detail: false,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [sizeWarnings, setSizeWarnings] = useState<string[]>([]);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const imageDimsRef = useRef<{ w: number; h: number } | null>(null);

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    imageDimsRef.current = { w: naturalWidth, h: naturalHeight };

    // Check if image is too small for any crop
    const warnings: string[] = [];
    for (const s of SECTIONS) {
      if (naturalWidth < s.width || naturalHeight < s.height) {
        warnings.push(`${s.label}: needs ${s.width}×${s.height}px, image is ${naturalWidth}×${naturalHeight}px`);
      }
    }
    setSizeWarnings(warnings);

    // Only initialize crops that haven't been set yet
    setCrops(prev => ({
      card: prev.card ?? makeCenteredCrop(naturalWidth, naturalHeight, 3 / 2),
      featured: prev.featured ?? makeCenteredCrop(naturalWidth, naturalHeight, 5 / 4),
      detail: prev.detail ?? makeCenteredCrop(naturalWidth, naturalHeight, 564 / 517),
    }));
  }, []);

  const currentSection = SECTIONS.find(s => s.key === activeTab)!;

  const handleCropChange = useCallback((c: Crop) => {
    setCrops(prev => ({ ...prev, [activeTab]: c }));
    setTouched(prev => ({ ...prev, [activeTab]: true }));
  }, [activeTab]);

  const generateCroppedBlob = useCallback(
    (image: HTMLImageElement, crop: Crop, targetW: number, targetH: number): Promise<Blob | null> => {
      const canvas = document.createElement('canvas');
      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;

      const px = {
        x: (crop.unit === '%' ? (crop.x / 100) * image.width : crop.x) * scaleX,
        y: (crop.unit === '%' ? (crop.y / 100) * image.height : crop.y) * scaleY,
        width: (crop.unit === '%' ? (crop.width / 100) * image.width : crop.width) * scaleX,
        height: (crop.unit === '%' ? (crop.height / 100) * image.height : crop.height) * scaleY,
      };

      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return Promise.resolve(null);

      ctx.drawImage(image, px.x, px.y, px.width, px.height, 0, 0, targetW, targetH);
      return new Promise(res => canvas.toBlob(res, 'image/webp', 0.85));
    },
    [],
  );

  const handleConfirm = useCallback(async () => {
    const image = imgRef.current;
    if (!image) return;

    setIsProcessing(true);
    try {
      const result: Record<string, Blob> = {};
      for (const section of SECTIONS) {
        const crop = crops[section.key];
        if (!crop) continue;
        const blob = await generateCroppedBlob(image, crop, section.width, section.height);
        if (blob) result[section.key] = blob;
      }

      if (Object.keys(result).length === SECTIONS.length) {
        onComplete(result as Record<keyof CoverCrops, Blob>);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [crops, generateCroppedBlob, onComplete]);

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onCancel(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle className="font-display">Crop Cover for Sections</DialogTitle>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as keyof CoverCrops)}
          className="shrink-0"
        >
          <TabsList className="w-full">
            {SECTIONS.map(s => (
              <TabsTrigger key={s.key} value={s.key} className="flex-1 text-xs gap-1">
                {touched[s.key] && <Check className="h-3 w-3 text-green-500" />}
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {sizeWarnings.length > 0 && (
          <Alert variant="destructive" className="shrink-0">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>Image too small for optimal quality:</strong>
              <ul className="mt-1 list-disc pl-4">
                {sizeWarnings.map(w => <li key={w}>{w}</li>)}
              </ul>
              Recommend uploading at least 1128×1034px.
            </AlertDescription>
          </Alert>
        )}

        {/* Single image + crop — stays mounted across tab switches */}
        <div className="flex-1 flex justify-center items-start overflow-auto min-h-0">
          <ReactCrop
            crop={crops[activeTab]}
            onChange={handleCropChange}
            aspect={currentSection.aspect}
            className="max-h-[55vh]"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              onLoad={onImageLoad}
              className="max-h-[55vh] object-contain"
              crossOrigin="anonymous"
            />
          </ReactCrop>
        </div>

        <DialogFooter className="shrink-0">
          <Button variant="outline" onClick={onCancel} disabled={isProcessing}>Cancel</Button>
          <Button onClick={handleConfirm} disabled={isProcessing}>
            {isProcessing ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processing...</> : 'Confirm All Crops'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
