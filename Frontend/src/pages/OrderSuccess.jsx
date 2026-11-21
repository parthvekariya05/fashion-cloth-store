import { Link, Navigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { SearchX } from 'lucide-react';
import { getOrder } from '../api/orderApi';
import useAuth from '../hooks/useAuth';
import usePageTitle from '../hooks/usePageTitle';
import { PAYMENT_METHOD } from '../lib/constants';
import { formatDate, formatPrice } from '../lib/format';
import EmptyState from '../components/ui/EmptyState';
import PageLoader from '../components/ui/PageLoader';
import ProductImage from '../components/ui/ProductImage';
import { buttonClasses } from '../components/ui/buttonClasses';

const COLORS = ['#4a3fd0', '#e0386b', '#ffc53d', '#17a673', '#8279f5'];
// the confetti is the same every time, so it is built once outside the component
const PIECES = Array.from({ length: 30 }, (_, i) => ({
  angle: (i / 30) * Math.PI * 2,
  distance: 90 + ((i * 37) % 80),
  color: COLORS[i % COLORS.length],
  size: 6 + (i % 4) * 2,
  spin: (i * 53) % 360,
}));

export default function OrderSuccess() {
  usePageTitle('Order placed');
  const { id } = useParams();
  const { user } = useAuth();
  const { data: order, isLoading, isError } = useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id), retry: false });

  if (isLoading) return <PageLoader />;
  if (isError || !order) {
    return (
      <EmptyState icon={SearchX} title="We could not find this order">
        <Link to="/account/orders" className={buttonClasses({ variant: 'primary' })}>
          My orders
        </Link>
      </EmptyState>
    );
  }
  if (order.orderStatus === 'pending') return <Navigate to={`/pay/${id}`} replace />;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <div className="relative mx-auto grid h-28 w-28 place-items-center">
        {PIECES.map((p, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 rounded-[2px]"
            style={{ width: p.size, height: p.size * 1.6, background: p.color }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 0 }}
            animate={{ x: Math.cos(p.angle) * p.distance, y: Math.sin(p.angle) * p.distance + 40, opacity: 0, scale: 1, rotate: p.spin }}
            transition={{ duration: 1.2, ease: 'easeOut', delay: 0.25 }}
          />
        ))}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="grid h-24 w-24 place-items-center rounded-full bg-leaf-500 shadow-lift"
        >
          <svg viewBox="0 0 52 52" className="h-12 w-12" fill="none" aria-hidden="true">
            <motion.path
              d="M14 27 L23 36 L39 17"
              stroke="white"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.3, duration: 0.5, ease: 'easeOut' }}
            />
          </svg>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-8 text-center">
        <h1 className="font-display text-4xl font-bold tracking-tight">Thank you{user ? `, ${user.name.split(' ')[0]}` : ''}!</h1>
        <p className="mt-2 text-mute">Your order is confirmed. A confirmation email is on its way.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-8 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-mute">Order number</dt>
            <dd className="font-display text-lg font-bold">{order.orderNumber}</dd>
          </div>
          <div>
            <dt className="text-mute">Expected delivery</dt>
            <dd className="font-display text-lg font-bold">{formatDate(order.estimatedDelivery, { weekday: 'short' })}</dd>
          </div>
          <div>
            <dt className="text-mute">Payment</dt>
            <dd className="font-display text-lg font-bold">{order.paymentMethod === 'cod' ? 'Pay on delivery' : `Paid by ${PAYMENT_METHOD[order.paymentMethod]}`}</dd>
          </div>
        </dl>
        <ul className="mt-6 divide-y divide-line border-t border-line">
          {order.items.map((item) => (
            <li key={item.variantId} className="flex items-center gap-4 py-3">
              <div className="w-14 shrink-0 overflow-hidden rounded-xl">
                <ProductImage src={item.image} name={item.name} alt={item.name} />
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="line-clamp-1 font-semibold">{item.name}</p>
                <p className="text-mute">
                  {item.color} / Size {item.size} / Qty {item.quantity}
                </p>
              </div>
              <p className="text-sm font-bold">{formatPrice(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-baseline justify-between border-t border-line pt-4">
          <span className="font-display font-bold">Total</span>
          <span className="font-display text-2xl font-extrabold">{formatPrice(order.total)}</span>
        </div>
      </motion.div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to={`/account/orders/${order._id}`} className={buttonClasses({ variant: 'primary', size: 'lg' })}>
          Track this order
        </Link>
        <Link to="/shop" className={buttonClasses({ variant: 'secondary', size: 'lg' })}>
          Keep shopping
        </Link>
      </div>
    </div>
  );
}
