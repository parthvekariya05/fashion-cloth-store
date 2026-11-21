import { motion } from 'motion/react';
import { Ruler } from 'lucide-react';

const stockTone = { 'In stock': 'text-leaf-600', 'Only few left': 'text-madder-600', 'Out of stock': 'text-mute' };

// Choose a color, then a size. A size is crossed out when it is sold out in the chosen color.
export default function VariantPicker({ options, variants, color, size, onColor, onSize, shakeCount, variant, onSizeGuide }) {
  const variantFor = (c, s) => variants.find((v) => v.color === c && v.size === s);

  return (
    <div className="space-y-6">
      {options.colors.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold">
            Color: <span className="font-normal text-mute">{color}</span>
          </p>
          <div className="flex flex-wrap gap-3">
            {options.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={c.name === color}
                onClick={() => onColor(c.name)}
                style={{ backgroundColor: c.hex || '#ccc' }}
                className={`h-10 w-10 rounded-full ring-offset-2 transition hover:scale-110 ${c.name === color ? 'ring-2 ring-dye-700' : 'ring-1 ring-line'}`}
              />
            ))}
          </div>
        </div>
      )}

      <motion.div key={shakeCount} animate={shakeCount ? { x: [0, -9, 9, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.45 }}>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold">Select size</p>
          {onSizeGuide && (
            <button type="button" onClick={onSizeGuide} className="inline-flex items-center gap-1.5 text-sm font-semibold text-dye-700 hover:underline">
              <Ruler className="h-4 w-4" aria-hidden="true" /> Size guide
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2.5" role="group" aria-label="Sizes">
          {options.sizes.map((s) => {
            const v = variantFor(color, s);
            const unavailable = !v || v.available <= 0;
            const active = s === size;
            return (
              <button
                key={s}
                type="button"
                disabled={unavailable}
                aria-pressed={active}
                aria-label={unavailable ? `${s}, sold out` : s}
                onClick={() => onSize(s)}
                className={`min-w-14 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-dye-700 text-white shadow-soft'
                    : unavailable
                      ? 'cursor-not-allowed bg-white text-mute/50 line-through ring-1 ring-line'
                      : 'bg-white text-ink ring-1 ring-line hover:ring-dye-400'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
        {variant && (
          <p className={`mt-3 text-sm font-semibold ${stockTone[variant.stockMessage] || 'text-mute'}`} aria-live="polite">
            {variant.stockMessage}
          </p>
        )}
      </motion.div>
    </div>
  );
}
