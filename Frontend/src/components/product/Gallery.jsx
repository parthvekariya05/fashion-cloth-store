import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import ProductImage from '../ui/ProductImage';

// Big picture with hover zoom, and small pictures to choose from
export default function Gallery({ images = [], name }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(null);
  const list = images.length ? images : [null];
  const current = list[Math.min(index, list.length - 1)];

  const onMove = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 });
  };

  return (
    <div className="grid gap-3 md:grid-cols-[84px_1fr]">
      {list.length > 1 && (
        <ul className="order-2 flex gap-3 md:order-1 md:flex-col" aria-label="Product pictures">
          {list.map((img, i) => (
            <li key={img?.url ?? i} className="w-20 shrink-0">
              <button
                type="button"
                aria-label={`Show picture ${i + 1}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={`block w-full overflow-hidden rounded-xl ring-2 transition ${i === index ? 'ring-dye-700' : 'ring-transparent hover:ring-dye-300'}`}
              >
                <ProductImage src={img?.url} name={name} alt={img?.alt || `${name}, picture ${i + 1}`} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div
        className="relative order-1 cursor-zoom-in overflow-hidden rounded-3xl bg-white ring-1 ring-line md:order-2"
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(null)}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={index} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div
              className="transition-transform duration-200 ease-out"
              style={zoom ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
            >
              <ProductImage src={current?.url} name={name} alt={current?.alt || name} ratio="aspect-[4/5]" />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
