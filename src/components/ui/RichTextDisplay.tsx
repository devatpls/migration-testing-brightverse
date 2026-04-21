import DOMPurify from 'dompurify';
import { cn } from '@/lib/utils';

interface RichTextDisplayProps {
  content: string;
  className?: string;
}

const isHtml = (text: string) => /<[a-z][\s\S]*>/i.test(text);

export function RichTextDisplay({ content, className }: RichTextDisplayProps) {
  if (!content) return null;

  // Backward compat: if plain text, render with whitespace-pre-wrap
  if (!isHtml(content)) {
    return <div className={cn('whitespace-pre-wrap text-sm leading-relaxed', className)}>{content}</div>;
  }

  const clean = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['h1', 'h2', 'h3', 'p', 'br', 'strong', 'em', 'u', 'ul', 'ol', 'li', 'blockquote', 'a', 'code'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });

  return (
    <div
      className={cn(
        'rich-text-display prose prose-invert prose-sm max-w-none',
        '[&_h1]:font-display [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mb-2 [&_h1]:mt-4',
        '[&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mb-2 [&_h2]:mt-3',
        '[&_h3]:font-display [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mb-1 [&_h3]:mt-2',
        '[&_p]:mb-2 [&_p]:leading-relaxed',
        '[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2',
        '[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2',
        '[&_li]:mb-1',
        '[&_blockquote]:border-l-2 [&_blockquote]:border-primary/50 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground',
        '[&_strong]:font-semibold [&_strong]:text-foreground',
        '[&_u]:underline',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
