import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Plus, Pencil, Eye, EyeOff, Trash2, Star } from 'lucide-react';
import { toast } from 'sonner';
import { ShopItemForm, type ShopItemRecord } from './ShopItemForm';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';

export function ShopManagement() {
  const { user } = useAuth();
  const [items, setItems] = useState<ShopItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ShopItemRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const fetch = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('shop_items')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setItems((data ?? []) as unknown as ShopItemRecord[]);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const openNew = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (it: ShopItemRecord) => { setEditing(it); setFormOpen(true); };

  const toggleActive = async (it: ShopItemRecord) => {
    const { error } = await supabase
      .from('shop_items')
      .update({ is_active: !it.is_active })
      .eq('id', it.id!);
    if (error) return toast.error(error.message);
    if (user) {
      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        action: it.is_active ? 'shop_item_archived' : 'shop_item_unarchived',
        entity_type: 'shop_item',
        entity_id: it.id!,
      });
    }
    toast.success(it.is_active ? 'Archived' : 'Activated');
    fetch();
  };

  const handleDelete = async (it: ShopItemRecord) => {
    if (!confirm(`Permanently delete "${it.name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from('shop_items').delete().eq('id', it.id!);
    if (error) return toast.error(error.message);
    if (user) {
      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        action: 'shop_item_deleted',
        entity_type: 'shop_item',
        entity_id: it.id!,
        metadata: { name: it.name } as any,
      });
    }
    toast.success('Item deleted');
    fetch();
  };

  return (
    <Card className="glass-card">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-display tracking-wider">Shop Items</CardTitle>
        <Button onClick={openNew} size="sm">
          <Plus className="h-4 w-4 mr-1.5" />
          Add Item
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12">
            <img src={bvLogoIcon} alt="" className="h-10 w-10 mx-auto opacity-30 mb-3" />
            <p className="text-sm text-muted-foreground">No shop items yet. Add your first prize.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Image</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">BP Cost</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((it) => {
                  const img = it.image_urls?.[0];
                  return (
                    <TableRow key={it.id}>
                      <TableCell>
                        <div className="h-12 w-12 rounded-md overflow-hidden bg-muted/30 border border-border/40">
                          {img ? (
                            <img src={img} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <img src={bvLogoIcon} alt="" className="h-full w-full object-contain p-2 opacity-40" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{it.name}</span>
                          {it.is_featured && <Star className="h-3.5 w-3.5 text-primary fill-primary" />}
                        </div>
                      </TableCell>
                      <TableCell className="capitalize text-sm text-muted-foreground">{it.category}</TableCell>
                      <TableCell className="text-right font-display font-bold text-primary">
                        {it.cost_points.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        {it.stock === null ? '∞' : it.stock}
                      </TableCell>
                      <TableCell>
                        {it.is_active ? (
                          <Badge variant="outline" className="border-primary/40 text-primary text-xs">Active</Badge>
                        ) : (
                          <Badge variant="outline" className="border-muted-foreground/40 text-muted-foreground text-xs">Archived</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(it)} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => toggleActive(it)} title={it.is_active ? 'Archive' : 'Activate'}>
                            {it.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(it)} title="Delete" className="text-destructive hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <ShopItemForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        item={editing}
        onSaved={fetch}
      />
    </Card>
  );
}
