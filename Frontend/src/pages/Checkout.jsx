import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Banknote, CreditCard, Landmark, MapPin, Plus, ShoppingBag, Smartphone } from 'lucide-react';
import { listAddresses } from '../api/addressApi';
import { getErrorMessage, statusOf } from '../api/client';
import { placeOrder } from '../api/orderApi';
import useCart from '../hooks/useCart';
import usePageTitle from '../hooks/usePageTitle';
import { makeKey } from '../lib/format';
import AddressForm from '../components/account/AddressForm';
import OrderSummary from '../components/cart/OrderSummary';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Overlay from '../components/ui/Overlay';
import ProductImage from '../components/ui/ProductImage';
import Skeleton from '../components/ui/Skeleton';
import { buttonClasses } from '../components/ui/buttonClasses';

const METHODS = [
  { value: 'cod', title: 'Cash on delivery', text: 'Pay when your order arrives.', icon: Banknote },
  { value: 'upi', title: 'UPI', text: 'Pay with any UPI app.', icon: Smartphone },
  { value: 'card', title: 'Credit or debit card', text: 'Visa, Mastercard and RuPay.', icon: CreditCard },
  { value: 'netbanking', title: 'Net banking', text: 'Pay from your bank account.', icon: Landmark },
];

const option = 'flex cursor-pointer gap-4 rounded-2xl bg-white p-4 ring-1 ring-line transition hover:ring-dye-300 peer-checked:ring-2 peer-checked:ring-dye-700 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-dye-600';

export default function Checkout() {
  usePageTitle('Checkout');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { items, summary, canCheckout, loading, refresh } = useCart();
  const addresses = useQuery({ queryKey: ['addresses'], queryFn: listAddresses });

  const [chosenAddress, setChosenAddress] = useState(null);
  const [method, setMethod] = useState('cod');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  // One key for this checkout page: a double click or retry can never create a second order.
  const [idempotencyKey] = useState(makeKey);

  const list = addresses.data ?? [];
  const addressId = chosenAddress ?? list.find((a) => a.isDefault)?._id ?? list[0]?._id ?? null;
  const online = method !== 'cod';

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState icon={ShoppingBag} title="Nothing to check out" text="Add something to your cart first.">
        <Link to="/shop" className={buttonClasses({ variant: 'primary' })}>
          Start shopping
        </Link>
      </EmptyState>
    );
  }

  const place = async () => {
    if (!addressId) {
      setError('Please choose or add a delivery address.');
      return;
    }
    setPlacing(true);
    setError('');
    try {
      const { order } = await placeOrder({ addressId, paymentMethod: method }, idempotencyKey);
      await refresh(); // the server emptied the cart
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(method === 'cod' ? `/order-success/${order._id}` : `/pay/${order._id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      if (statusOf(err) === 409) refresh(); // stock changed: show the cart as it is now
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight">Checkout</h1>

      {!canCheckout && (
        <Alert type="warning" className="mt-6">
          Some items in your cart need attention.{' '}
          <Link to="/cart" className="font-semibold underline">
            Go back to the cart
          </Link>
        </Alert>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          <section aria-labelledby="address-heading">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="address-heading" className="font-display text-2xl font-bold">
                Delivery address
              </h2>
              <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add new
              </Button>
            </div>
            {addresses.isLoading ? (
              <Skeleton className="h-28" />
            ) : list.length === 0 ? (
              <button type="button" onClick={() => setAdding(true)} className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-dye-300 bg-white p-6 text-left font-semibold text-dye-700 hover:bg-dye-50">
                <MapPin className="h-5 w-5" aria-hidden="true" /> Add your delivery address
              </button>
            ) : (
              <div role="radiogroup" aria-label="Delivery address" className="grid gap-3 sm:grid-cols-2">
                {list.map((a) => (
                  <div key={a._id} className="relative">
                    <input type="radio" id={`addr-${a._id}`} name="address" className="peer sr-only" checked={addressId === a._id} onChange={() => setChosenAddress(a._id)} />
                    <label htmlFor={`addr-${a._id}`} className={`${option} h-full flex-col gap-1`}>
                      <span className="flex items-center justify-between font-semibold">
                        {a.fullName}
                        <span className="rounded-full bg-dye-100 px-2 py-0.5 text-xs capitalize text-dye-800">{a.isDefault ? 'Default' : a.type}</span>
                      </span>
                      <span className="text-sm text-mute">
                        {a.line1}
                        {a.line2 ? `, ${a.line2}` : ''}
                        {a.landmark ? `, ${a.landmark}` : ''}
                      </span>
                      <span className="text-sm text-mute">
                        {a.city}, {a.state} - {a.pincode}
                      </span>
                      <span className="text-sm text-mute">Mobile: {a.phone}</span>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="payment-heading">
            <h2 id="payment-heading" className="mb-4 font-display text-2xl font-bold">
              Payment method
            </h2>
            <div role="radiogroup" aria-label="Payment method" className="grid gap-3 sm:grid-cols-2">
              {METHODS.map((m) => (
                <div key={m.value} className="relative">
                  <input type="radio" id={`pay-${m.value}`} name="payment" className="peer sr-only" checked={method === m.value} onChange={() => setMethod(m.value)} />
                  <label htmlFor={`pay-${m.value}`} className={`${option} items-center`}>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-dye-100 text-dye-700">
                      <m.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-semibold">{m.title}</span>
                      <span className="block text-sm text-mute">{m.text}</span>
                    </span>
                  </label>
                </div>
              ))}
            </div>
            {online && (
              <Alert type="info" className="mt-4">
                Demo mode: you will see a practice payment screen next. No real money is charged.
              </Alert>
            )}
          </section>

          <section aria-labelledby="items-heading">
            <h2 id="items-heading" className="mb-4 font-display text-2xl font-bold">
              Review items
            </h2>
            <ul className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
              {items.map((item) => (
                <motion.li key={item.variantId} layout className="flex items-center gap-4 p-4">
                  <div className="w-16 shrink-0 overflow-hidden rounded-xl">
                    <ProductImage src={item.image} name={item.name} alt={item.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-semibold">{item.name}</p>
                    <p className="text-sm text-mute">
                      {item.color} / Size {item.size} / Qty {item.quantity}
                    </p>
                    {item.issue && <p className="text-sm font-semibold text-madder-600">{item.issue}</p>}
                  </div>
                </motion.li>
              ))}
            </ul>
          </section>
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <OrderSummary summary={summary} showProgress={false}>
            {error && <Alert>{error}</Alert>}
            <Button size="lg" className="w-full" loading={placing} disabled={!canCheckout} onClick={place}>
              {online ? 'Continue to payment' : 'Place order'}
            </Button>
            <p className="text-center text-xs text-mute">The total is checked again by the server when you place the order.</p>
          </OrderSummary>
        </div>
      </div>

      <Overlay open={adding} onClose={() => setAdding(false)} title="Add a delivery address" width="max-w-2xl">
        <AddressForm
          onCancel={() => setAdding(false)}
          onSaved={(saved) => {
            setChosenAddress(saved._id);
            setAdding(false);
          }}
        />
      </Overlay>
    </div>
  );
}
