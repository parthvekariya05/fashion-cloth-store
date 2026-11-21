import { Minus, Plus } from 'lucide-react';
import { motion } from 'motion/react';

export default function QuantityStepper({ value, onChange, min = 1, max = 10, disabled = false, label = 'Quantity' }) {
  const btn =
    'grid h-9 w-9 place-items-center rounded-full text-ink transition hover:bg-dye-100 active:scale-90 disabled:pointer-events-none disabled:opacity-40';

  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-full bg-white ring-1 ring-line">
      <button type="button" aria-label="Decrease quantity" className={btn} disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <output aria-live="polite" className="w-8 overflow-hidden text-center text-sm font-bold">
        <motion.span key={value} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
          {value}
        </motion.span>
      </output>
      <button type="button" aria-label="Increase quantity" className={btn} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
