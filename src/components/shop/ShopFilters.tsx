import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export const SHOP_CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'featured', label: 'Featured' },
  { value: 'apparel', label: 'Apparel' },
  { value: 'gear', label: 'Gear' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'digital', label: 'Digital' },
  { value: 'cosmetic', label: 'Cosmetic' },
  { value: 'other', label: 'Other' },
] as const;

export type SortOption = 'featured' | 'cost-asc' | 'cost-desc' | 'newest';

interface ShopFiltersProps {
  category: string;
  onCategoryChange: (value: string) => void;
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
}

export function ShopFilters({ category, onCategoryChange, sort, onSortChange }: ShopFiltersProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
      <div className="flex flex-wrap gap-2">
        {SHOP_CATEGORIES.map((c) => {
          const active = category === c.value;
          return (
            <button
              key={c.value}
              onClick={() => onCategoryChange(c.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-display uppercase tracking-wider border transition-all ${
                active
                  ? 'bg-primary text-primary-foreground border-primary shadow-[0_0_12px_-2px_hsl(var(--primary)/0.6)]'
                  : 'bg-card/40 text-muted-foreground border-border/60 hover:border-primary/40 hover:text-foreground'
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <Select value={sort} onValueChange={(v) => onSortChange(v as SortOption)}>
        <SelectTrigger className="filter-pill-trigger w-auto min-w-[180px]">
          <SelectValue placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="featured">Featured first</SelectItem>
          <SelectItem value="cost-asc">BP: Low to High</SelectItem>
          <SelectItem value="cost-desc">BP: High to Low</SelectItem>
          <SelectItem value="newest">Newest</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
