import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ShoppingBag, Trash2 } from 'lucide-react';
import useCart from '../../hooks/useCart';
import useUi from '../../hooks/useUi';
import { formatPrice } from '../../lib/format';
import Overlay from '../ui/Overlay';
import ProductImage from '../ui/ProductImage';
import QuantityStepper from '../ui/QuantityStepper';
import EmptyState from '../ui/EmptyState';
import Skeleton from '../ui/Skeleton';
import AnimatedNumber from '../ui/AnimatedNumber';
import ShippingProgress from '../cart/ShippingProgress';
import { buttonClasses } from '../ui/buttonClasses';

export default function CartDrawer() {
  const { cartOpen, closeCart } = useUi();
  const { items, summary, itemCount, busy, loading, setQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  const go = (to) => {
    closeCart();
    navigate(to);
  };

  return (
    <Overlay open={cartOpen} onClose={closeCart} side="right" title={itemCount ? `Your cart (${itemCount})` : 'Your cart'}>
      {loading ? (
        <div className="space-y-4 p-5">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Pick something you like and it will wait for you here.">
          <button type="button" onClick={() => go('/shop')} className={buttonClasses({ variant: 'primary' })}>
            Start shopping
          </button>
        </EmptyState>
      ) : (
        <div className="flex min-h-full flex-col">
          <ul className="flex-1 divide-y divide-line px-5">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.li
                  key={item.variantId}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, x: 60, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <div className="flex gap-4 py-4">
                    <Link to={`/product/${item.slug}`} onClick={closeCart} className="w-20 shrink-0 overflow-hidden rounded-xl">
                      <ProductImage src={item.image} name={item.name} alt={item.name} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
                      <p className="mt-0.5 text-xs text-mute">
                        {item.size} / {item.color}
                      </p>
                      {item.issue && <p className="mt-1 text-xs font-semibold text-madder-600">{item.issue}</p>}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <QuantityStepper
                          value={item.quantity}
                          max={Math.max(item.maxQuantity, 1)}
                          disabled={busy}
                          onChange={(q) => setQuantity(item.variantId, q)}
                        />
                        <span className="text-sm font-bold">{formatPrice(item.lineTotal)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      disabled={busy}
                      onClick={() => removeItem(item.variantId)}
                      className="self-start rounded-full p-2 text-mute transition hover:bg-madder-50 hover:text-madder-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <div className="sticky bottom-0 space-y-4 border-t border-line bg-white p-5">
            {summary && <ShippingProgress subtotal={summary.subtotal} threshold={summary.freeShippingAbove} />}
            <div className="flex items-center justify-between text-base font-bold">
              <span>Subtotal</span>
              <span>{summary ? <AnimatedNumber value={summary.subtotal} /> : '-'}</span>
            </div>
            <p className="-mt-2 text-xs text-mute">Shipping and the final total are shown at checkout.</p>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => go('/cart')} className={buttonClasses({ variant: 'secondary' })}>
                View cart
              </button>
              <button type="button" onClick={() => go('/checkout')} className={buttonClasses({ variant: 'primary' })}>
                Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </Overlay>
  );
}
