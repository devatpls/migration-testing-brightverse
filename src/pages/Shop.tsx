import { useEffect, useMemo, useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ShopItemCard, type ShopItem } from '@/components/shop/ShopItemCard';
import { ShopItemDialog } from '@/components/shop/ShopItemDialog';
import { ShopFilters, type SortOption } from '@/components/shop/ShopFilters';
import { Skeleton } from '@/components/ui/skeleton';
import { ShoppingBag } from 'lucide-react';
import { BpIcon } from '@/components/BpIcon';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';

export default function Shop() {
  const { user } = useAuth();
  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [bpBalance, setBpBalance] = useState<number | null>(null);
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<SortOption>('featured');
  const [selected, setSelected] = useState<ShopItem | null>(null);

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    if (user) fetchBalance(user.id);
    else setBpBalance(null);
  }, [user]);

  const fetchItems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('shop_items')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (!error && data) setItems(data as unknown as ShopItem[]);
    setLoading(false);
  };

  const fetchBalance = async (uid: string) => {
    const { data } = await supabase
      .from('wallets')
      .select('balance')
      .eq('user_id', uid)
      .maybeSingle();
    setBpBalance(data?.balance ?? 0);
  };

  const filtered = useMemo(() => {
    let list = [...items];
    if (category === 'featured') {
      list = list.filter((i) => i.is_featured);
    } else if (category !== 'all') {
      list = list.filter((i) => i.category === category);
    }
    switch (sort) {
      case 'cost-asc':
        list.sort((a, b) => a.cost_points - b.cost_points);
        break;
      case 'cost-desc':
        list.sort((a, b) => b.cost_points - a.cost_points);
        break;
      case 'newest':
        // already sorted by created_at desc
        break;
      case 'featured':
      default:
        list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    }
    return list;
  }, [items, category, sort]);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-7xl animate-fade-in">
        {/* Header */}
        <div className="flex items-start md:items-center justify-between flex-col md:flex-row gap-4 mb-8">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-7 w-7 text-primary" />
            <div>
              <h1 className="font-display text-3xl tracking-wider text-glow">BrightVerse Shop</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Spend BrightPoints on exclusive gear, apparel & merch. Redemption launching soon.
              </p>
            </div>
          </div>

          {user && bpBalance !== null && (
            <div className="glass-card border-primary/30 px-4 py-2.5 rounded-lg flex items-center gap-2">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Balance</span>
              <div className="flex items-center gap-1.5 font-display font-bold text-primary text-glow">
                <BpIcon size={18} />
                <span className="text-lg leading-none">{bpBalance.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>

        {/* Featured is now a filter pill (see ShopFilters) */}

        {/* Filters + Grid */}
        <ShopFilters category={category} onCategoryChange={setCategory} sort={sort} onSortChange={setSort} />

        {loading ? (
          <div className="flex flex-wrap gap-5 justify-center sm:justify-start">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} style={{ width: 275, height: 460 }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-card rounded-lg py-16 text-center">
            <img src={bvLogoIcon} alt="" className="h-12 w-12 mx-auto opacity-30 mb-4" />
            <p className="font-display text-lg tracking-wider mb-1">No items yet</p>
            <p className="text-sm text-muted-foreground">
              Check back soon — new gear is on the way.
            </p>
          </div>
        ) : (
          <div id="shop-grid" className="flex flex-wrap gap-5 justify-center sm:justify-start">
            {filtered.map((item, i) => (
              <div key={item.id} className="animate-stagger-in" style={{ animationDelay: `${Math.min(i * 90, 700)}ms` }}>
                <ShopItemCard item={item} onClick={() => setSelected(item)} />
              </div>
            ))}
          </div>
        )}
      </div>

      <ShopItemDialog item={selected} open={!!selected} onClose={() => setSelected(null)} />
    </Layout>
  );
}
