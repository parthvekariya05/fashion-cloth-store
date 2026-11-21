import { Star } from 'lucide-react';

export default function Stars({ value = 0, count = 0 }) {
  if (!count) return null;
  return (
    <p className="flex items-center gap-1.5 text-sm text-mute" aria-label={`Rated ${value.toFixed(1)} out of 5 by ${count} customers`}>
      <span className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className={`h-4 w-4 ${n <= Math.round(value) ? 'fill-turmeric-400 text-turmeric-400' : 'text-line'}`} />
        ))}
      </span>
      <span>{value.toFixed(1)} ({count})</span>
    </p>
  );
}
