import { ChevronLeft, ChevronRight } from 'lucide-react';

// numbers around the current page, for example 1 ... 4 5 6 ... 12
function pagesToShow(page, total) {
  const set = new Set([1, total, page - 1, page, page + 1]);
  const list = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out = [];
  list.forEach((n, i) => {
    if (i > 0 && n - list[i - 1] > 1) out.push('gap-' + n);
    out.push(n);
  });
  return out;
}

export default function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, hasPrev, hasNext } = pagination;
  const btn = 'grid h-10 min-w-10 place-items-center rounded-full px-3 text-sm font-semibold transition';

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
      <button type="button" aria-label="Previous page" disabled={!hasPrev} onClick={() => onPage(page - 1)} className={`${btn} bg-white ring-1 ring-line hover:bg-dye-50 disabled:opacity-40`}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      {pagesToShow(page, totalPages).map((n) =>
        typeof n === 'string' ? (
          <span key={n} className="px-1 text-mute" aria-hidden="true">...</span>
        ) : (
          <button
            key={n}
            type="button"
            aria-label={`Page ${n}`}
            aria-current={n === page ? 'page' : undefined}
            onClick={() => onPage(n)}
            className={`${btn} ${n === page ? 'bg-dye-700 text-white shadow-soft' : 'bg-white ring-1 ring-line hover:bg-dye-50'}`}
          >
            {n}
          </button>
        )
      )}
      <button type="button" aria-label="Next page" disabled={!hasNext} onClick={() => onPage(page + 1)} className={`${btn} bg-white ring-1 ring-line hover:bg-dye-50 disabled:opacity-40`}>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
