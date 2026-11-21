import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ShoppingBag } from 'lucide-react';
import useCart from '../hooks/useCart';
import usePageTitle from '../hooks/usePageTitle';
import { formatPrice } from '../lib/format';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ProductImage from '../components/ui/ProductImage';
import Skeleton from '../components/ui/Skeleton';
import { buttonClasses } from '../components/ui/buttonClasses';
import CartLine from '../components/cart/CartLine';
import OrderSummary from '../components/cart/OrderSummary';

export default function Cart() {
  usePageTitle('Your cart');
  const { items, savedForLater, summary, canCheckout, loading, busy, setQuantity, removeItem, saveForLater, moveToCart, removeSaved } = useCart();

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
    );
  }

  if (items.length === 0 && savedForLater.length === 0) {
    return (
      <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Pick something you like and it will wait for you here.">
        <Link to="/shop" className={buttonClasses({ variant: 'primary' })}>
          Start shopping
        </Link>
      </EmptyState>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight">Your cart</h1>

      {items.length === 0 ? (
        <p className="mt-6 text-mute">Your cart is empty. Move something back from the saved items below.</p>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <ul className="space-y-4" aria-label="Items in your cart">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <CartLine key={item.variantId} item={item} busy={busy} onQuantity={setQuantity} onRemove={removeItem} onSave={saveForLater} />
              ))}
            </AnimatePresence>
          </ul>

          <div className="lg:sticky lg:top-28 lg:self-start">
            <OrderSummary summary={summary}>
              {canCheckout ? (
                <Link to="/checkout" className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}>
                  Proceed to checkout
                </Link>
              ) : (
                <>
                  <Button size="lg" className="w-full" disabled>
                    Proceed to checkout
                  </Button>
                  <Alert type="warning">Some items need your attention. Fix the items marked in red to continue.</Alert>
                </>
              )}
              <Link to="/shop" className="block text-center text-sm font-semibold text-dye-700 hover:underline">
                Continue shopping
              </Link>
            </OrderSummary>
          </div>
        </div>
      )}

      {savedForLater.length > 0 && (
        <section aria-label="Saved for later" className="mt-14">
          <h2 className="font-display text-2xl font-bold">Saved for later ({savedForLater.length})</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            <AnimatePresence initial={false}>
              {savedForLater.map((item) => (
                <motion.li
                  key={item.variantId}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex gap-4 rounded-3xl bg-white p-4 ring-1 ring-line"
                >
                  <div className="w-20 shrink-0 overflow-hidden rounded-xl">
                    <ProductImage src={item.image} name={item.name} alt={item.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-mute">
                      {item.color} / Size {item.size} / {formatPrice(item.price)}
                    </p>
                    {item.issue && <p className="mt-1 text-xs font-semibold text-madder-600">{item.issue}</p>}
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" variant="secondary" disabled={busy || !item.purchasable} onClick={() => moveToCart(item.variantId)}>
                        Move to cart
                      </Button>
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => removeSaved(item.variantId)}>
                        Remove
                      </Button>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}
    </div>
  );
}
