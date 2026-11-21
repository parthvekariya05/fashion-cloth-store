import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, SearchX } from 'lucide-react';
import toast from 'react-hot-toast';
import { cancelOrder, getOrder } from '../../api/orderApi';
import { getErrorMessage } from '../../api/client';
import usePageTitle from '../../hooks/usePageTitle';
import { CANCELLABLE, PAYMENT_METHOD, PAYMENT_STATUS } from '../../lib/constants';
import { formatDate, formatDateTime, formatPrice } from '../../lib/format';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Overlay from '../../components/ui/Overlay';
import PageLoader from '../../components/ui/PageLoader';
import ProductImage from '../../components/ui/ProductImage';
import { buttonClasses } from '../../components/ui/buttonClasses';
import OrderTimeline from '../../components/account/OrderTimeline';
import StatusBadge from '../../components/account/StatusBadge';

export default function OrderDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { data: order, isLoading, isError } = useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id), retry: false });
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  usePageTitle(order ? `Order ${order.orderNumber}` : 'Order');

  if (isLoading) return <PageLoader />;
  if (isError || !order) {
    return (
      <EmptyState icon={SearchX} title="We could not find this order">
        <Link to="/account/orders" className={buttonClasses({ variant: 'primary' })}>
          Back to orders
        </Link>
      </EmptyState>
    );
  }

  const canCancel = CANCELLABLE.includes(order.orderStatus);
  const a = order.shippingAddress;

  const doCancel = async () => {
    setCancelling(true);
    setError('');
    try {
      const updated = await cancelOrder(id, reason.trim());
      queryClient.setQueryData(['order', id], updated);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Your order was cancelled');
      setConfirming(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div>
      <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-dye-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All orders
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold">{order.orderNumber}</h2>
          <p className="text-sm text-mute">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.orderStatus} />
      </div>

      {order.orderStatus === 'pending' && (
        <Alert type="warning" className="mt-5">
          This order is waiting for payment.{' '}
          <Link to={`/pay/${order._id}`} className="font-semibold underline">
            Pay now
          </Link>
        </Alert>
      )}

      <section aria-label="Order progress" className="mt-8 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line">
        <OrderTimeline order={order} />
        {order.trackingReference && (
          <p className="mt-6 text-sm">
            Tracking reference: <span className="font-bold">{order.trackingReference}</span>
          </p>
        )}
        {!['cancelled', 'delivered'].includes(order.orderStatus) && (
          <p className="mt-4 text-sm text-mute">Expected delivery by {formatDate(order.estimatedDelivery, { weekday: 'long' })}</p>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section aria-label="Items" className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line">
          <h3 className="font-display text-xl font-bold">Items</h3>
          <ul className="mt-2 divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.variantId} className="flex items-center gap-4 py-4">
                <div className="w-16 shrink-0 overflow-hidden rounded-xl">
                  <ProductImage src={item.image} name={item.name} alt={item.name} />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-2 font-semibold">{item.name}</p>
                  <p className="text-mute">
                    {item.color} / Size {item.size} / Qty {item.quantity}
                  </p>
                </div>
                <p className="font-bold">{formatPrice(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section aria-label="Payment" className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line">
            <h3 className="font-display text-xl font-bold">Payment</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-mute">Method</dt>
                <dd className="font-semibold">{PAYMENT_METHOD[order.paymentMethod]}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mute">Status</dt>
                <dd className="font-semibold">{PAYMENT_STATUS[order.paymentStatus]}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2">
                <dt className="text-mute">Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mute">Shipping</dt>
                <dd>{order.shippingFee ? formatPrice(order.shippingFee) : 'Free'}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 font-display text-lg font-extrabold">
                <dt>Total</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section aria-label="Delivery address" className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line">
            <h3 className="font-display text-xl font-bold">Delivery address</h3>
            <address className="mt-3 text-sm not-italic leading-relaxed text-mute">
              <span className="font-semibold text-ink">{a.fullName}</span>
              <br />
              {a.line1}
              {a.line2 ? `, ${a.line2}` : ''}
              {a.landmark ? `, ${a.landmark}` : ''}
              <br />
              {a.city}, {a.state} - {a.pincode}
              <br />
              Mobile: {a.phone}
            </address>
          </section>

          {canCancel && (
            <Button variant="danger" className="w-full" onClick={() => setConfirming(true)}>
              Cancel this order
            </Button>
          )}
        </div>
      </div>

      <Overlay open={confirming} onClose={() => setConfirming(false)} title="Cancel this order?">
        <div className="space-y-4 p-5">
          <p className="text-sm text-mute">The items go back to the store. If you already paid, the payment is returned (demo).</p>
          <div>
            <label htmlFor="cancel-reason" className="mb-1.5 block text-sm font-semibold">
              Reason (optional)
            </label>
            <textarea
              id="cancel-reason"
              rows={3}
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="block w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm hover:border-dye-300 focus:border-dye-600"
            />
          </div>
          {error && <Alert>{error}</Alert>}
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Keep order
            </Button>
            <Button variant="accent" loading={cancelling} onClick={doCancel}>
              Yes, cancel it
            </Button>
          </div>
        </div>
      </Overlay>
    </div>
  );
}
