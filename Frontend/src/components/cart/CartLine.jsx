import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bookmark, Trash2 } from 'lucide-react';
import { formatPrice } from '../../lib/format';
import ProductImage from '../ui/ProductImage';
import QuantityStepper from '../ui/QuantityStepper';

export default function CartLine({ item, busy, onQuantity, onRemove, onSave }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -60, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.28 }}
      className={`flex gap-4 rounded-3xl bg-white p-4 shadow-soft ring-1 sm:gap-5 sm:p-5 ${item.issue ? 'ring-madder-300' : 'ring-line'}`}
    >
      <Link to={`/product/${item.slug}`} className="w-24 shrink-0 overflow-hidden rounded-2xl sm:w-28">
        <ProductImage src={item.image} name={item.name} alt={item.name} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-mute">{item.brand}</p>
            <Link to={`/product/${item.slug}`} className="line-clamp-2 font-semibold hover:text-dye-700">
              {item.name}
            </Link>
            <p className="mt-1 flex items-center gap-2 text-sm text-mute">
              <span className="inline-block h-3.5 w-3.5 rounded-full ring-1 ring-line" style={{ backgroundColor: item.colorHex || '#ccc' }} aria-hidden="true" />
              {item.color} / Size {item.size}
            </p>
          </div>
          <p className="shrink-0 font-display text-lg font-bold">{formatPrice(item.lineTotal)}</p>
        </div>

        {item.issue && <p className="mt-2 rounded-lg bg-madder-50 px-3 py-1.5 text-sm font-semibold text-madder-700">{item.issue}. Change the quantity or remove it.</p>}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
          <QuantityStepper value={item.quantity} max={Math.max(item.maxQuantity, 1)} disabled={busy} onChange={(q) => onQuantity(item.variantId, q)} />
          <div className="flex items-center gap-1">
            <button type="button" disabled={busy} onClick={() => onSave(item.variantId)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-dye-700 transition hover:bg-dye-50">
              <Bookmark className="h-4 w-4" aria-hidden="true" /> Save for later
            </button>
            <button type="button" aria-label={`Remove ${item.name}`} disabled={busy} onClick={() => onRemove(item.variantId)} className="rounded-full p-2 text-mute transition hover:bg-madder-50 hover:text-madder-600">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </motion.li>
  );
}
