import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { adjustStock } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Overlay from '../ui/Overlay';
import { fieldClasses } from '../ui/fieldClasses';

const REASONS = ['New batch received', 'Damaged item', 'Stock count correction', 'Returned to supplier'];

// Add stock or take it away, with a reason that goes into the stock history.
// Render it with key={variant?._id} so it starts fresh for each variant.
export default function StockAdjustModal({ variant, productName, onClose, onDone }) {
  const [mode, setMode] = useState('add');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const n = /^\d+$/.test(qty) ? Number(qty) : 0;
  const change = mode === 'add' ? n : -n;
  const newStock = variant ? variant.stock + change : 0;
  const tooLow = variant && n > 0 && newStock < variant.reservedStock;
  const valid = n > 0 && n <= 100000 && reason.trim().length >= 3 && !tooLow;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await adjustStock(variant._id, { type: mode === 'add' ? 'restock' : 'adjustment', change, reason: reason.trim() });
      toast.success('Stock updated');
      onDone?.();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const seg = (active) => `flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${active ? 'bg-dye-700 text-white shadow-soft' : 'text-ink hover:bg-dye-50'}`;

  return (
    <Overlay open={Boolean(variant)} onClose={onClose} title="Change stock">
      {variant && (
        <form onSubmit={submit} className="space-y-5 p-5">
          <div className="rounded-2xl bg-dye-50 p-4 text-sm">
            <p className="font-semibold">{productName || variant.productName}</p>
            <p className="text-mute">
              {variant.sku} / {variant.color} / Size {variant.size}
            </p>
            <p className="mt-2">
              In stock: <strong>{variant.stock}</strong>, reserved by customers: <strong>{variant.reservedStock}</strong>
            </p>
          </div>

          <div role="group" aria-label="What do you want to do" className="flex rounded-full bg-white p-1 ring-1 ring-line">
            <button type="button" aria-pressed={mode === 'add'} onClick={() => setMode('add')} className={seg(mode === 'add')}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Add stock
            </button>
            <button type="button" aria-pressed={mode === 'remove'} onClick={() => setMode('remove')} className={seg(mode === 'remove')}>
              <Minus className="h-4 w-4" aria-hidden="true" /> Remove stock
            </button>
          </div>

          <div>
            <label htmlFor="stock-qty" className="mb-1.5 block text-sm font-semibold">
              How many pieces?
            </label>
            <input id="stock-qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} className={fieldClasses(false)} />
            {n > 0 && !tooLow && (
              <p className="mt-1.5 text-sm text-mute" aria-live="polite">
                New stock will be <strong className="text-ink">{newStock}</strong>
              </p>
            )}
            {tooLow && (
              <p role="alert" className="mt-1.5 text-sm text-madder-600">
                Stock cannot go below the {variant.reservedStock} pieces reserved by customers.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="stock-reason" className="mb-1.5 block text-sm font-semibold">
              Reason
            </label>
            <input id="stock-reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} className={fieldClasses(false)} />
            <div className="mt-2 flex flex-wrap gap-2">
              {REASONS.map((r) => (
                <button key={r} type="button" onClick={() => setReason(r)} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-dye-700 ring-1 ring-dye-200 hover:bg-dye-50">
                  {r}
                </button>
              ))}
            </div>
          </div>

          {error && <Alert>{error}</Alert>}
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy} disabled={!valid}>
              Save stock
            </Button>
          </div>
        </form>
      )}
    </Overlay>
  );
}
