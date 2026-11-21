import { formatPrice } from '../../lib/format';
import AnimatedNumber from '../ui/AnimatedNumber';
import ShippingProgress from './ShippingProgress';

// The money box shown beside the cart and the checkout. The server calculates every number.
export default function OrderSummary({ summary, showProgress = true, children }) {
  if (!summary) return null;
  const rows = [
    ['Subtotal', <AnimatedNumber key="s" value={summary.subtotal} />],
    ...(summary.savings > 0 ? [['You save', <span key="v" className="font-semibold text-leaf-600">-{formatPrice(summary.savings)}</span>]] : []),
    ['Shipping', summary.shippingFee === 0 ? <span key="f" className="font-semibold text-leaf-600">Free</span> : formatPrice(summary.shippingFee)],
  ];

  return (
    <aside aria-label="Order summary" className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line">
      <h2 className="font-display text-xl font-bold">Order summary</h2>
      {showProgress && summary.subtotal > 0 && (
        <div className="mt-4">
          <ShippingProgress subtotal={summary.subtotal} threshold={summary.freeShippingAbove} />
        </div>
      )}
      <dl className="mt-5 space-y-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <dt className="text-mute">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <dt className="font-display text-base font-bold">Total</dt>
          <dd className="font-display text-2xl font-extrabold">
            <AnimatedNumber value={summary.total} />
          </dd>
        </div>
      </dl>
      {summary.note && <p className="mt-3 text-xs text-mute">{summary.note}</p>}
      {children && <div className="mt-5 space-y-3">{children}</div>}
    </aside>
  );
}
