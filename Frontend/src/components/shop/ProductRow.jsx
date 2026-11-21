import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { getProducts } from '../../api/catalogApi';
import ProductCard from './ProductCard';
import Skeleton from '../ui/Skeleton';

// A sliding row of products for the home page: new arrivals, bestsellers, offers
export default function ProductRow({ title, subtitle, params, to }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['product-row', params],
    queryFn: () => getProducts({ ...params, limit: 8 }),
    staleTime: 5 * 60_000,
  });
  const products = data?.data ?? [];

  if (isError || (!isLoading && products.length === 0)) return null;

  return (
    <section aria-label={title} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-tight">{title}</h2>
          {subtitle && <p className="mt-1 text-mute">{subtitle}</p>}
        </div>
        <Link to={to} className="group inline-flex items-center gap-1 text-sm font-semibold text-dye-700 hover:text-dye-900">
          View all <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {isLoading
          ? Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="w-44 shrink-0 sm:w-56">
                <Skeleton className="aspect-[3/4] rounded-2xl" />
                <Skeleton className="mt-3 h-4 w-4/5" />
              </div>
            ))
          : products.map((p, i) => (
              <div key={p._id} className="w-44 shrink-0 snap-start sm:w-56 lg:w-64">
                <ProductCard product={p} index={i} />
              </div>
            ))}
      </div>
    </section>
  );
}
