import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { getCategories } from '../../api/catalogApi';
import { GENDER_SWATCH } from '../../lib/swatches';
import Swatch from '../ui/Swatch';

// shown if the categories could not be loaded
const FALLBACK = [
  { _id: 'men', slug: 'men', name: 'Men', gender: 'men', children: [] },
  { _id: 'women', slug: 'women', name: 'Women', gender: 'women', children: [] },
  { _id: 'kids', slug: 'kids', name: 'Kids', gender: 'kids', children: [] },
];

const linkClass = 'relative px-3 py-2 text-sm font-semibold text-ink transition hover:text-dye-600';

export default function MegaMenu() {
  const [active, setActive] = useState(null);
  const { data } = useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: 10 * 60_000 });
  const tops = data?.length ? data : FALLBACK;
  const current = tops.find((t) => t.slug === active);

  return (
    <div
      className="hidden lg:block"
      onMouseLeave={() => setActive(null)}
      onKeyDown={(e) => e.key === 'Escape' && setActive(null)}
    >
      <nav aria-label="Main" className="flex items-center">
        {tops.map((t) => (
          <Link
            key={t.slug}
            to={`/shop?gender=${t.gender}`}
            onMouseEnter={() => setActive(t.slug)}
            onFocus={() => setActive(t.slug)}
            onClick={() => setActive(null)}
            className={linkClass}
          >
            {t.name}
            {active === t.slug && (
              <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded bg-madder-500" />
            )}
          </Link>
        ))}
        <Link to="/shop?offers=true" onMouseEnter={() => setActive(null)} className={`${linkClass} text-madder-600 hover:text-madder-700`}>
          Offers
        </Link>
      </nav>

      <AnimatePresence>
        {current && current.children.length > 0 && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-full border-t border-line bg-white shadow-lift"
          >
            <div className="mx-auto grid max-w-7xl gap-8 px-8 py-8 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <p className="font-display text-xl font-bold">Shop {current.name}</p>
                <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1">
                  {current.children.map((c) => (
                    <li key={c._id}>
                      <Link
                        to={`/shop?gender=${current.gender}&category=${c.slug}`}
                        onClick={() => setActive(null)}
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-ink transition hover:bg-dye-50 hover:text-dye-700"
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={`/shop?gender=${current.gender}`}
                onClick={() => setActive(null)}
                className="group block overflow-hidden rounded-2xl"
              >
                <Swatch {...GENDER_SWATCH[current.gender]} className="flex min-h-36 items-end p-5 text-white">
                  <span className="absolute inset-0 bg-linear-to-t from-dye-950/70 to-transparent" aria-hidden="true" />
                  <span className="relative flex items-center gap-2 font-display text-lg font-bold">
                    See everything for {current.name.toLowerCase()}
                    <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </Swatch>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
