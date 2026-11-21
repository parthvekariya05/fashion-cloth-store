import ProductCard from './ProductCard';
import Skeleton from '../ui/Skeleton';

export function ProductGrid({ products, dimmed = false }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-9 transition-opacity duration-200 sm:grid-cols-3 xl:grid-cols-4 ${dimmed ? 'opacity-50' : ''}`}>
      {products.map((p, i) => (
        <li key={p._id}>
          <ProductCard product={p} index={i} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div role="status" aria-label="Loading products" className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[3/4] rounded-2xl" />
          <Skeleton className="mt-3 h-3 w-1/3" />
          <Skeleton className="mt-2 h-4 w-4/5" />
          <Skeleton className="mt-2 h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}
