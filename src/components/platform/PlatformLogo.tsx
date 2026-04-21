import playstationLogo from '@/assets/platform-playstation.png';
import pcLogo from '@/assets/platform-pc.png';
import xboxLogo from '@/assets/platform-xbox.png';
import { cn } from '@/lib/utils';

const PLATFORM_LOGOS = {
  PlayStation: {
    src: playstationLogo,
    alt: 'PlayStation logo',
  },
  PC: {
    src: pcLogo,
    alt: 'PC platform logo',
  },
  Xbox: {
    src: xboxLogo,
    alt: 'Xbox logo',
  },
} as const;

const sizeClasses = {
  sm: 'h-3.5',
  md: 'h-4',
  lg: 'h-5',
  xl: 'h-6',
} as const;

export type KnownPlatform = keyof typeof PLATFORM_LOGOS;
export type PlatformValue = KnownPlatform | 'Crossplatform';

export const ALL_PLATFORMS: KnownPlatform[] = ['PC', 'PlayStation', 'Xbox'];

export function normalizePlatform(platform?: string | null): PlatformValue | null {
  if (!platform) return null;
  if (platform === 'Crossplatform' || platform.toLowerCase() === 'crossplatform') return 'Crossplatform';
  if (platform === 'PC') return 'PC';
  if (platform === 'Xbox' || platform.toLowerCase().includes('xbox')) return 'Xbox';
  if (platform.toLowerCase().includes('playstation')) return 'PlayStation';
  return null;
}

export function getPlatformLabel(platform?: string | null) {
  return normalizePlatform(platform) ?? platform ?? 'Platform';
}

interface PlatformLogoProps {
  platform?: string | null;
  size?: keyof typeof sizeClasses;
  className?: string;
  labelClassName?: string;
}

export function PlatformLogo({
  platform,
  size = 'md',
  className,
  labelClassName,
}: PlatformLogoProps) {
  const normalizedPlatform = normalizePlatform(platform);

  if (!normalizedPlatform) {
    return (
      <span className={cn('inline-flex items-center text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground', className)}>
        <span className={cn('sr-only', labelClassName)}>{getPlatformLabel(platform)}</span>
        ?
      </span>
    );
  }

  if (normalizedPlatform === 'Crossplatform') {
    return (
      <span className={cn('inline-flex items-center justify-center gap-1', className)}>
        {ALL_PLATFORMS.map((p) => (
          <img
            key={p}
            src={PLATFORM_LOGOS[p].src}
            alt=""
            aria-hidden="true"
            className={cn(sizeClasses[size], 'w-auto shrink-0 object-contain')}
            loading="lazy"
          />
        ))}
        <span className={cn('sr-only', labelClassName)}>Crossplatform (PC, PlayStation, Xbox)</span>
      </span>
    );
  }

  const logo = PLATFORM_LOGOS[normalizedPlatform];

  return (
    <span className={cn('inline-flex items-center justify-center', className)}>
      <img
        src={logo.src}
        alt=""
        aria-hidden="true"
        className={cn(sizeClasses[size], 'w-auto shrink-0 object-contain')}
        loading="lazy"
      />
      <span className={cn('sr-only', labelClassName)}>{normalizedPlatform}</span>
    </span>
  );
}
