import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useSignedProofUrl } from '@/hooks/useSignedProofUrl';
import { Image as ImageIcon, ExternalLink, Loader2 } from 'lucide-react';

interface ProofViewerProps {
  value: string | null | undefined;
  trigger: React.ReactNode;
  title?: string;
}

/**
 * Click-to-zoom proof viewer. Renders the provided trigger as a button that
 * opens a Dialog showing the full image inline (signed URL).
 */
export function ProofViewer({ value, trigger, title = 'Match Proof' }: ProofViewerProps) {
  const [open, setOpen] = useState(false);
  const url = useSignedProofUrl(value);

  if (!value) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-left bg-transparent border-0 p-0 cursor-pointer"
      >
        {trigger}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl bg-background/95 backdrop-blur p-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4" />
              {title}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center bg-black/60 rounded-md min-h-[300px] max-h-[80vh] overflow-hidden">
            {url ? (
              <img
                src={url}
                alt={title}
                className="max-h-[75vh] w-auto object-contain"
              />
            ) : (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            )}
          </div>
          {url && (
            <div className="flex justify-end">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
              >
                <ExternalLink className="h-3 w-3" />
                Open in new tab
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
