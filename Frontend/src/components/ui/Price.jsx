import { formatPrice } from '../../lib/format';

const sizes = {
  sm: { now: 'text-base', was: 'text-xs' },
  md: { now: 'text-lg', was: 'text-sm' },
  lg: { now: 'text-3xl', was: 'text-base' },
};

export default function Price({ price, mrp, discountPercent = 0, size = 'md', className = '' }) {
  const s = sizes[size];
  const onSale = mrp > price;

  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className={`font-display font-bold text-ink ${s.now}`}>{formatPrice(price)}</span>
      {onSale && (
        <>
          <span className={`text-mute line-through ${s.was}`}>
            <span className="sr-only">Original price </span>
            {formatPrice(mrp)}
          </span>
          {discountPercent > 0 && <span className={`font-semibold text-madder-600 ${s.was}`}>{discountPercent}% off</span>}
        </>
      )}
    </p>
  );
}
