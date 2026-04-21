import bronzeBadge from '@/assets/tiers/bronze.png';
import silverBadge from '@/assets/tiers/silver.png';
import goldBadge from '@/assets/tiers/gold.png';
import platinumBadge from '@/assets/tiers/platinum.png';
import diamondBadge from '@/assets/tiers/diamond.png';
import eliteBadge from '@/assets/tiers/elite.png';

export interface TierConfigItem {
  min: number;
  max: number;
  label: string;
  css: string;
  badge: string;
}

export const TIER_CONFIG: TierConfigItem[] = [
  { min: 0, max: 500, label: 'BRONZE', css: 'tier-bronze', badge: bronzeBadge },
  { min: 500, max: 1250, label: 'SILVER', css: 'tier-silver', badge: silverBadge },
  { min: 1250, max: 2500, label: 'GOLD', css: 'tier-gold', badge: goldBadge },
  { min: 2500, max: 4500, label: 'PLATINUM', css: 'tier-platinum', badge: platinumBadge },
  { min: 4500, max: 7500, label: 'DIAMOND', css: 'tier-diamond', badge: diamondBadge },
  { min: 7500, max: Infinity, label: 'ELITE', css: 'tier-elite', badge: eliteBadge },
];

export function getTier(xp: number): TierConfigItem {
  return TIER_CONFIG.find((t) => xp >= t.min && xp < t.max) ?? TIER_CONFIG[TIER_CONFIG.length - 1];
}

export function formatTierRange(min: number, max: number): string {
  return max === Infinity ? `${min.toLocaleString()}+ XP` : `${min.toLocaleString()}–${(max - 1).toLocaleString()} XP`;
}
