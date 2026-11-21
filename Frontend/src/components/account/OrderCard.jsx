import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { PAYMENT_METHOD } from '../../lib/constants';
import { formatDate, formatPrice } from '../../lib/format';
import ProductImage from '../ui/ProductImage';
import StatusBadge from './StatusBadge';

export default function OrderCard({ order, index = 0 }) {
  const shown = order.items.slice(0, 4);
  const more = order.items.length - shown.length;
  const awaitingPayment = order.orderStatus === 'pending';

  return (
    <motion.li
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 6) * 0.06, duration: 0.35 }}
    >
      <Link
        to={`/account/orders/${order._id}`}
        className="group block rounded-3xl bg-white p-5 shadow-soft ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lift"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold">{order.orderNumber}</p>
            <p className="text-sm text-mute">
              Placed on {formatDate(order.createdAt)} / {PAYMENT_METHOD[order.paymentMethod]}
            </p>
          </div>
          <StatusBadge status={order.orderStatus} />
        </div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="flex -space-x-3">
            {shown.map((item) => (
              <div key={item.variantId} className="w-14 overflow-hidden rounded-xl ring-2 ring-white">
                <ProductImage src={item.image} name={item.name} alt={item.name} />
              </div>
            ))}
            {more > 0 && <span className="grid w-14 place-items-center rounded-xl bg-dye-100 text-sm font-bold text-dye-800 ring-2 ring-white">+{more}</span>}
          </div>
          <div className="flex items-center gap-3 text-right">
            <div>
              <p className="font-display text-xl font-bold">{formatPrice(order.total)}</p>
              {awaitingPayment && <p className="text-xs font-semibold text-madder-600">Payment pending</p>}
            </div>
            <ChevronRight className="h-5 w-5 text-mute transition group-hover:translate-x-1" aria-hidden="true" />
          </div>
        </div>
      </Link>
    </motion.li>
  );
}
