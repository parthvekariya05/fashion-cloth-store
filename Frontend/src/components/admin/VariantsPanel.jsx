import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { Boxes, Pencil, Plus } from 'lucide-react';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { createVariant, updateVariant } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/client';
import Alert from '../ui/Alert';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Overlay from '../ui/Overlay';
import StockAdjustModal from './StockAdjustModal';
import Toggle from './Toggle';
import { card, row, shell, table, td, th } from './tableClasses';

const wholeNumber = (max, text) =>
  z.string().regex(/^\d+$/, text).refine((v) => Number(v) <= max, text);

const variantSchema = z.object({
  sku: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/, 'SKU: 3 to 40 letters, numbers or -'),
  size: z.string().trim().min(1, 'Enter a size').max(20, 'Too long'),
  color: z.string().trim().min(2, 'Enter a color').max(30, 'Too long'),
  colorHex: z.string().trim().regex(/^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}))?$/, 'Use a color like #FF0000'),
  stock: wholeNumber(100000, 'Enter 0 to 100000'),
  lowStockThreshold: wholeNumber(1000, 'Enter 0 to 1000'),
});

function VariantForm({ productId, initial, onClose, onSaved }) {
  const editing = Boolean(initial?._id);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(variantSchema),
    defaultValues: {
      sku: initial?.sku ?? '',
      size: initial?.size ?? '',
      color: initial?.color ?? '',
      colorHex: initial?.colorHex ?? '',
      stock: String(initial?.stock ?? 0),
      lowStockThreshold: String(initial?.lowStockThreshold ?? 5),
    },
  });
  const hex = useWatch({ control, name: 'colorHex' });

  const onSubmit = async (v) => {
    setServerError('');
    const common = { sku: v.sku.toUpperCase(), size: v.size, color: v.color, lowStockThreshold: Number(v.lowStockThreshold), ...(v.colorHex && { colorHex: v.colorHex }) };
    try {
      if (editing) await updateVariant(initial._id, common);
      else await createVariant(productId, { ...common, stock: Number(v.stock) });
      toast.success(editing ? 'Variant saved' : 'Variant added');
      onSaved();
      onClose();
    } catch (error) {
      const fields = Object.entries(getFieldErrors(error)).filter(([f]) => f in v);
      fields.forEach(([field, message]) => setError(field, { type: 'server', message }));
      if (fields.length === 0) setServerError(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 p-5">
      {serverError && <Alert>{serverError}</Alert>}
      <Input label="SKU (a unique code)" error={errors.sku?.message} {...register('sku')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Size" hint="For example S, M, L, 30 or 4-5Y" error={errors.size?.message} {...register('size')} />
        <Input label="Color name" error={errors.color?.message} {...register('color')} />
      </div>
      <div>
        <label htmlFor="variant-hex" className="mb-1.5 block text-sm font-semibold">
          Color swatch (optional)
        </label>
        <div className="flex items-center gap-3">
          <input
            type="color"
            aria-label="Pick a swatch color"
            value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#cccccc'}
            onChange={(e) => setValue('colorHex', e.target.value, { shouldValidate: true })}
            className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-white p-1"
          />
          <input id="variant-hex" placeholder="#000000" className="block w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm hover:border-dye-300 focus:border-dye-600" {...register('colorHex')} />
        </div>
        {errors.colorHex && <p role="alert" className="mt-1.5 text-sm text-madder-600">{errors.colorHex.message}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {!editing && <Input label="Starting stock" inputMode="numeric" error={errors.stock?.message} {...register('stock')} />}
        <Input label="Low stock warning at" inputMode="numeric" hint="Warn me when this few are left" error={errors.lowStockThreshold?.message} {...register('lowStockThreshold')} />
      </div>
      {editing && <p className="text-sm text-mute">To change how many pieces are in stock, use the Stock button, so the change is written to the stock history.</p>}
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {editing ? 'Save variant' : 'Add variant'}
        </Button>
      </div>
    </form>
  );
}

// Sizes and colors of one product, with stock for each
export default function VariantsPanel({ productId, productName, variants, onChanged }) {
  const [form, setForm] = useState(null); // null = closed, {} = new, variant = edit
  const [adjusting, setAdjusting] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const toggleActive = async (v) => {
    setTogglingId(v._id);
    try {
      await updateVariant(v._id, { isActive: !v.isActive });
      onChanged();
      toast.success(v.isActive ? 'Variant hidden from the store' : 'Variant visible again');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <section aria-label="Sizes and colors" className={`${card} mt-8`}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Sizes and colors</h2>
          <p className="text-sm text-mute">Each size and color has its own stock. Customers can only buy active ones.</p>
        </div>
        <Button onClick={() => setForm({})}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add variant
        </Button>
      </div>

      {variants.length === 0 ? (
        <p className="rounded-2xl bg-dye-50 p-6 text-center text-sm text-mute">No sizes or colors yet. Add the first one so customers can buy this product.</p>
      ) : (
        <div className={shell}>
          <table className={table}>
            <thead>
              <tr>
                <th className={th}>Color</th>
                <th className={th}>Size</th>
                <th className={th}>SKU</th>
                <th className={th}>In stock</th>
                <th className={th}>Reserved</th>
                <th className={th}>Available</th>
                <th className={th}>Active</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {variants.map((v) => (
                  <motion.tr key={v._id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`${row} ${v.isActive ? '' : 'opacity-60'}`}>
                    <td className={td}>
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 rounded-full ring-1 ring-line" style={{ backgroundColor: v.colorHex || '#ccc' }} aria-hidden="true" />
                        {v.color}
                      </span>
                    </td>
                    <td className={`${td} font-semibold`}>{v.size}</td>
                    <td className={`${td} text-mute`}>{v.sku}</td>
                    <td className={td}>{v.stock}</td>
                    <td className={`${td} text-mute`}>{v.reservedStock}</td>
                    <td className={td}>
                      {v.available <= 0 ? <Badge tone="red">Sold out</Badge> : v.available <= v.lowStockThreshold ? <Badge tone="amber">{v.available} left</Badge> : <span className="font-semibold">{v.available}</span>}
                    </td>
                    <td className={td}>
                      <Toggle checked={v.isActive} disabled={togglingId === v._id} label={`${v.color} ${v.size} active`} onChange={() => toggleActive(v)} />
                    </td>
                    <td className={`${td} text-right`}>
                      <div className="flex justify-end gap-1">
                        <button type="button" aria-label={`Change stock of ${v.color} ${v.size}`} onClick={() => setAdjusting(v)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-dye-700 transition hover:bg-dye-50">
                          <Boxes className="h-4 w-4" aria-hidden="true" /> Stock
                        </button>
                        <button type="button" aria-label={`Edit ${v.color} ${v.size}`} onClick={() => setForm(v)} className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-dye-100 hover:text-ink">
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      <Overlay open={form !== null} onClose={() => setForm(null)} title={form?._id ? 'Edit variant' : 'Add a variant'} width="max-w-xl">
        {form !== null && <VariantForm key={form._id ?? 'new'} productId={productId} initial={form} onClose={() => setForm(null)} onSaved={onChanged} />}
      </Overlay>
      <StockAdjustModal key={adjusting?._id ?? 'none'} variant={adjusting} productName={productName} onClose={() => setAdjusting(null)} onDone={onChanged} />
    </section>
  );
}
