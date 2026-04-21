import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Resolves a stored proof_image_url value (either a relative storage path
 * like "userId/matchId-ts.jpg" or a legacy full public URL) into a short-lived
 * signed URL that respects RLS on the private match-proofs bucket.
 */
export function useSignedProofUrl(value: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!value) {
      setUrl(null);
      return;
    }
    const path = extractMatchProofPath(value);
    if (!path) {
      // Not a match-proofs asset (e.g. external URL) — pass through.
      setUrl(value);
      return;
    }
    supabase.storage
      .from('match-proofs')
      .createSignedUrl(path, 3600)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data?.signedUrl) {
          setUrl(null);
          return;
        }
        setUrl(data.signedUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [value]);

  return url;
}

export function extractMatchProofPath(value: string): string | null {
  if (!value) return null;
  // Legacy full URL → strip everything up to and including /match-proofs/
  const marker = '/match-proofs/';
  const idx = value.indexOf(marker);
  if (idx >= 0) return value.slice(idx + marker.length);
  // Already a relative path (no scheme)
  if (!/^https?:\/\//i.test(value)) return value;
  return null;
}
