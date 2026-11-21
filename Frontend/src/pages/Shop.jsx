import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SearchX, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { getCategories, getFilterOptions, getProducts } from '../api/catalogApi';
import { getErrorMessage } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';
import useUi from '../hooks/useUi';
import { SORT_OPTIONS } from '../lib/constants';
import { formatPrice } from '../lib/format';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Overlay from '../components/ui/Overlay';
import Pagination from '../components/ui/Pagination';
import Select from '../components/ui/Select';
import FilterPanel from '../components/shop/FilterPanel';
import { FILTER_KEYS, countActiveFilters } from '../lib/filters';
import { ProductGrid, ProductGridSkeleton } from '../components/shop/ProductGrid';

const LIMIT = 12;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// the address bar -> the values the server understands
function buildApiParams(params) {
  const out = { limit: LIMIT, sort: params.get('sort') || 'newest', page: Math.max(1, Number(params.get('page')) || 1) };
  ['q', 'gender', 'category', 'brand', 'size', 'color', 'minPrice', 'maxPrice'].forEach((key) => {
    if (params.get(key)) out[key] = params.get(key);
  });
  ['offers', 'featured', 'bestseller'].forEach((key) => {
    if (params.get(key) === 'true') out[key] = true;
  });
  return out;
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const { openAssistant } = useUi();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const apiParams = useMemo(() => buildApiParams(params), [params]);
  const products = useQuery({ queryKey: ['products', apiParams], queryFn: () => getProducts(apiParams), placeholderData: keepPreviousData });
  const options = useQuery({ queryKey: ['filter-options'], queryFn: getFilterOptions, staleTime: 10 * 60_000 });
  const categories = useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: 10 * 60_000 });

  // change some parts of the address bar; going to another filter always returns to page 1
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '') next.delete(key);
      else next.set(key, String(value));
    });
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const clearFilters = () => {
    const next = new URLSearchParams(params);
    FILTER_KEYS.forEach((key) => next.delete(key));
    next.delete('page');
    setParams(next);
  };

  const goToPage = (n) => {
    update({ page: n });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const q = params.get('q');
  const gender = params.get('gender');
  const categorySlug = params.get('category');
  const categoryName = categories.data?.flatMap((c) => c.children).find((c) => c.slug === categorySlug)?.name;

  const heading = q
    ? `Results for “${q}”`
    : categoryName
      ? `${gender ? `${cap(gender)}'s ` : ''}${categoryName}`
      : gender
        ? `${cap(gender)}'s clothing`
        : params.get('offers') === 'true'
          ? 'Offers and deals'
          : 'All clothing';
  usePageTitle(heading);

  // small chips above the grid that show what is filtered and let you remove each one
  const chips = [];
  if (q) chips.push({ key: 'q', label: `Search: ${q}`, remove: { q: null } });
  if (gender) chips.push({ key: 'gender', label: cap(gender), remove: { gender: null, category: null } });
  if (categoryName) chips.push({ key: 'category', label: categoryName, remove: { category: null } });
  (params.get('brand') || '').split(',').filter(Boolean).forEach((slug) => {
    const name = options.data?.brands.find((b) => b.slug === slug)?.name ?? slug;
    const rest = params.get('brand').split(',').filter((s) => s !== slug).join(',');
    chips.push({ key: `brand-${slug}`, label: name, remove: { brand: rest || null } });
  });
  (params.get('size') || '').split(',').filter(Boolean).forEach((s) => {
    const rest = params.get('size').split(',').filter((x) => x !== s).join(',');
    chips.push({ key: `size-${s}`, label: `Size ${s}`, remove: { size: rest || null } });
  });
  (params.get('color') || '').split(',').filter(Boolean).forEach((c) => {
    const rest = params.get('color').split(',').filter((x) => x !== c).join(',');
    chips.push({ key: `color-${c}`, label: c, remove: { color: rest || null } });
  });
  if (params.get('minPrice') || params.get('maxPrice')) {
    const min = params.get('minPrice');
    const max = params.get('maxPrice');
    const label = min && max ? `${formatPrice(min)} to ${formatPrice(max)}` : max ? `Under ${formatPrice(max)}` : `Above ${formatPrice(min)}`;
    chips.push({ key: 'price', label, remove: { minPrice: null, maxPrice: null } });
  }
  if (params.get('offers') === 'true') chips.push({ key: 'offers', label: 'On offer', remove: { offers: null } });
  if (params.get('featured') === 'true') chips.push({ key: 'featured', label: 'Featured', remove: { featured: null } });
  if (params.get('bestseller') === 'true') chips.push({ key: 'bestseller', label: 'Bestsellers', remove: { bestseller: null } });

  const activeCount = countActiveFilters(params);
  const result = products.data;
  const total = result?.pagination.total ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Shop' }]} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{heading}</h1>
          <p className="mt-1 text-mute" aria-live="polite">
            {products.isLoading ? 'Loading products' : `${total} ${total === 1 ? 'product' : 'products'}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters{activeCount > 0 && ` (${activeCount})`}
          </Button>
          <Select
            hideLabel
            label="Sort by"
            value={params.get('sort') || 'newest'}
            onChange={(e) => update({ sort: e.target.value === 'newest' ? null : e.target.value })}
            className="w-52"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => update(c.remove)}
              aria-label={`Remove filter ${c.label}`}
              className="group inline-flex items-center gap-1.5 rounded-full bg-dye-100 px-3 py-1.5 text-sm font-semibold text-dye-800 transition hover:bg-madder-100 hover:text-madder-700"
            >
              {c.label}
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}
          {chips.some((c) => c.key !== 'q') && (
            <button type="button" onClick={clearFilters} className="px-2 text-sm font-semibold text-madder-600 hover:underline">
              Clear all filters
            </button>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pr-3">
            <FilterPanel params={params} update={update} options={options.data} categories={categories.data} />
          </div>
        </aside>

        <section aria-label="Products">
          {products.isError && !result ? (
            <Alert>
              {getErrorMessage(products.error)}{' '}
              <button type="button" className="font-semibold underline" onClick={() => products.refetch()}>
                Try again
              </button>
            </Alert>
          ) : products.isLoading ? (
            <ProductGridSkeleton />
          ) : result.data.length === 0 ? (
            <EmptyState icon={SearchX} title="No products found" text="Try removing a filter or searching for something else.">
              {chips.length > 0 && (
                <Button variant="primary" onClick={() => setParams(new URLSearchParams())}>
                  Clear filters
                </Button>
              )}
              <Button variant="secondary" onClick={openAssistant}>
                <Sparkles className="h-4 w-4 text-madder-500" aria-hidden="true" /> Ask the AI stylist
              </Button>
            </EmptyState>
          ) : (
            <>
              <ProductGrid products={result.data} dimmed={products.isPlaceholderData} />
              <Pagination pagination={result.pagination} onPage={goToPage} />
            </>
          )}
        </section>
      </div>

      <Overlay open={filtersOpen} onClose={() => setFiltersOpen(false)} side="bottom" title="Filters">
        <div className="p-5">
          <FilterPanel params={params} update={update} options={options.data} categories={categories.data} />
        </div>
        <div className="sticky bottom-0 flex gap-3 border-t border-line bg-white p-4">
          <Button variant="secondary" className="flex-1" onClick={clearFilters}>
            Clear
          </Button>
          <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
            Show {total} {total === 1 ? 'product' : 'products'}
          </Button>
        </div>
      </Overlay>

      <p className="mt-10 text-center text-sm text-mute">
        Not sure what to pick?{' '}
        <Link to="/help" className="font-semibold text-dye-700 underline">
          Read our size and returns help
        </Link>
      </p>
    </div>
  );
}
