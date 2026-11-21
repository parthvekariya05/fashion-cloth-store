import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import ProductImage from '../ui/ProductImage';
import Price from '../ui/Price';
import Stars from '../ui/Stars';

export default function ProductCard({ product, index = 0 }) {
  const image = product.images?.[0];

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index, 8) * 0.05, ease: 'easeOut' }}
      className="group"
    >
      <Link to={`/product/${product.slug}`} className="block rounded-2xl">
        <div className="relative overflow-hidden rounded-2xl bg-white ring-1 ring-line transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
          <ProductImage
            src={image?.url}
            alt={image?.alt || product.name}
            name={product.name}
            className="transition duration-700 group-hover:scale-105"
          />
          {product.discountPercent > 0 && product.inStock && (
            <span className="absolute left-3 top-3 rounded-full bg-turmeric-400 px-2.5 py-1 text-xs font-extrabold text-ink shadow-soft">
              {product.discountPercent}% off
            </span>
          )}
          {product.isBestseller && product.inStock && (
            <span className="absolute right-3 top-3 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
              Bestseller
            </span>
          )}
          {!product.inStock && (
            <div className="absolute inset-0 grid place-items-center bg-white/75 text-sm font-bold text-ink">Sold out</div>
          )}
          <span className="absolute inset-x-3 bottom-3 flex translate-y-3 items-center justify-center gap-1 rounded-full bg-ink/90 py-2 text-sm font-semibold text-white opacity-0 backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
            View details <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-3 px-1">
          <p className="text-xs font-semibold text-mute">{product.brand?.name}</p>
          <h3 className="mt-0.5 line-clamp-2 font-sans text-sm font-semibold leading-snug">{product.name}</h3>
          <Stars value={product.ratingAvg} count={product.ratingCount} />
          <Price price={product.salePrice} mrp={product.mrp} discountPercent={product.discountPercent} size="sm" className="mt-1.5" />
        </div>
      </Link>
    </motion.article>
  );
}
