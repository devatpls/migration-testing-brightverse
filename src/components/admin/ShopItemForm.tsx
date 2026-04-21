import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { Loader2, Upload, X, Star, StarOff } from 'lucide-react';
import { toast } from 'sonner';

export interface ShopItemRecord {
  id?: string;
  name: string;
  description: string | null;
  cost_points: number;
  category: string;
  stock: number | null;
  is_active: boolean;
  is_featured: boolean;
  image_urls: string[];
}

interface ShopItemFormProps {
  open: boolean;
  onClose: () => void;
  item: ShopItemRecord | null;
  onSaved: () => void;
}

const CATEGORIES = ['apparel', 'gear', 'accessories', 'digital', 'cosmetic'];
const CUSTOM_CATEGORY = '__custom__';
const MAX_IMAGES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const empty: ShopItemRecord = {
  name: '',
  description: '',
  cost_points: 100,
  category: 'gear',
  stock: null,
  is_active: true,
  is_featured: false,
  image_urls: [],
};

export function ShopItemForm({ open, onClose, item, onSaved }: ShopItemFormProps) {
  const { user } = useAuth();
  const [form, setForm] = useState<ShopItemRecord>(empty);
  const [unlimitedStock, setUnlimitedStock] = useState(true);
  const [stockInput, setStockInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isCustomCategory, setIsCustomCategory] = useState(false);

  useEffect(() => {
    if (item) {
      setForm(item);
      setUnlimitedStock(item.stock === null);
      setStockInput(item.stock?.toString() ?? '');
      setIsCustomCategory(!!item.category && !CATEGORIES.includes(item.category));
    } else {
      setForm(empty);
      setUnlimitedStock(true);
      setStockInput('');
      setIsCustomCategory(false);
    }
  }, [item, open]);

  const update = <K extends keyof ShopItemRecord>(k: K, v: ShopItemRecord[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;
    if (form.image_urls.length + files.length > MAX_IMAGES) {
      toast.error(`Maximum ${MAX_IMAGES} images per item`);
      return;
    }
    setUploading(true);
    const uploaded: string[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name}: not an image`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`${file.name}: max 5MB`);
        continue;
      }
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${user?.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('shop-item-images').upload(path, file, { upsert: false });
      if (error) {
        toast.error(`Upload failed: ${error.message}`);
        continue;
      }
      const { data } = supabase.storage.from('shop-item-images').getPublicUrl(path);
      uploaded.push(data.publicUrl);
    }
    if (uploaded.length) update('image_urls', [...form.image_urls, ...uploaded]);
    setUploading(false);
  };

  const removeImage = (idx: number) => {
    update('image_urls', form.image_urls.filter((_, i) => i !== idx));
  };

  const setPrimary = (idx: number) => {
    if (idx === 0) return;
    const next = [...form.image_urls];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    update('image_urls', next);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    if (form.cost_points <= 0) {
      toast.error('BP cost must be greater than 0');
      return;
    }
    if (!form.category.trim()) {
      toast.error('Category is required');
      return;
    }
    const stockValue = unlimitedStock ? null : Math.max(0, parseInt(stockInput || '0', 10));

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description ?? '',
      cost_points: Math.floor(form.cost_points),
      category: form.category.trim(),
      stock: stockValue,
      is_active: form.is_active,
      is_featured: form.is_featured,
      image_urls: form.image_urls,
    };

    let error: { message: string } | null = null;
    let savedId = form.id;

    if (form.id) {
      const res = await supabase.from('shop_items').update(payload).eq('id', form.id);
      error = res.error;
    } else {
      const res = await supabase.from('shop_items').insert(payload).select('id').maybeSingle();
      error = res.error;
      savedId = res.data?.id;
    }

    if (error) {
      toast.error(`Save failed: ${error.message}`);
      setSaving(false);
      return;
    }

    // Audit log
    if (user && savedId) {
      await supabase.from('admin_audit_log').insert({
        admin_id: user.id,
        action: form.id ? 'shop_item_updated' : 'shop_item_created',
        entity_type: 'shop_item',
        entity_id: savedId,
        metadata: { name: payload.name, cost_points: payload.cost_points } as any,
      });
    }

    toast.success(form.id ? 'Item updated' : 'Item created');
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wider">
            {form.id ? 'Edit Shop Item' : 'New Shop Item'}
          </DialogTitle>
          <DialogDescription>Configure name, cost, stock and gallery images.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Images */}
          <div className="space-y-2">
            <Label>Images (up to {MAX_IMAGES}, first = primary)</Label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {form.image_urls.map((url, i) => (
                <div key={url} className="relative aspect-square rounded-md overflow-hidden border border-border/60 group">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  {i === 0 && (
                    <span className="absolute top-1 left-1 bg-primary text-primary-foreground text-[10px] px-1.5 py-0.5 rounded font-display tracking-wider">
                      PRIMARY
                    </span>
                  )}
                  <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                    {i !== 0 && (
                      <button
                        type="button"
                        onClick={() => setPrimary(i)}
                        className="bg-background/80 hover:bg-background p-1.5 rounded"
                        title="Set as primary"
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="bg-destructive/80 hover:bg-destructive p-1.5 rounded"
                      title="Remove"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {form.image_urls.length < MAX_IMAGES && (
                <label className="aspect-square rounded-md border-2 border-dashed border-border/60 hover:border-primary/60 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors">
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  ) : (
                    <>
                      <Upload className="h-5 w-5 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground">Add</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={handleUpload}
                    disabled={uploading}
                  />
                </label>
              )}
            </div>
            <p className="text-xs text-muted-foreground">JPG, PNG, WebP • Max 5MB each</p>
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label>Name *</Label>
            <Input value={form.name} onChange={(e) => update('name', e.target.value)} maxLength={100} />
          </div>

          {/* Category + Cost */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={isCustomCategory ? CUSTOM_CATEGORY : form.category}
                onValueChange={(v) => {
                  if (v === CUSTOM_CATEGORY) {
                    setIsCustomCategory(true);
                    update('category', '');
                  } else {
                    setIsCustomCategory(false);
                    update('category', v);
                  }
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                  ))}
                  <SelectItem value={CUSTOM_CATEGORY}>Custom…</SelectItem>
                </SelectContent>
              </Select>
              {isCustomCategory && (
                <Input
                  placeholder="Enter custom category"
                  value={form.category}
                  maxLength={40}
                  onChange={(e) => update('category', e.target.value.toLowerCase().replace(/[^a-z0-9\s-]/g, '').slice(0, 40))}
                />
              )}
            </div>
            <div className="space-y-2">
              <Label>BP Cost *</Label>
              <Input
                type="number"
                min={1}
                value={form.cost_points}
                onChange={(e) => update('cost_points', parseInt(e.target.value || '0', 10))}
              />
            </div>
          </div>

          {/* Stock */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Stock</Label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Unlimited</span>
                <Switch checked={unlimitedStock} onCheckedChange={setUnlimitedStock} />
              </div>
            </div>
            {!unlimitedStock && (
              <Input
                type="number"
                min={0}
                placeholder="Quantity available"
                value={stockInput}
                onChange={(e) => setStockInput(e.target.value)}
              />
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Description</Label>
            <RichTextEditor
              value={form.description ?? ''}
              onChange={(html) => update('description', html)}
              placeholder="Describe the item, sizing, fulfillment notes…"
            />
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <label className="flex items-center justify-between glass-card px-3 py-2 rounded-md cursor-pointer">
              <span className="text-sm">Active (visible)</span>
              <Switch checked={form.is_active} onCheckedChange={(v) => update('is_active', v)} />
            </label>
            <label className="flex items-center justify-between glass-card px-3 py-2 rounded-md cursor-pointer">
              <span className="text-sm">Featured</span>
              <Switch checked={form.is_featured} onCheckedChange={(v) => update('is_featured', v)} />
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving || uploading}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {form.id ? 'Save Changes' : 'Create Item'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
