import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, PackageCheck, SearchX, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { cancelAdminOrder, getAdminOrder, markCodPaid, setOrderStatus } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import { CANCELLABLE, PAYMENT_METHOD, PAYMENT_STATUS } from '../../lib/constants';
import { formatDateTime, formatPrice } from '../../lib/format';
import OrderTimeline from '../../components/account/OrderTimeline';
import StatusBadge from '../../components/account/StatusBadge';
import AdminPage from '../../components/admin/AdminPage';
import { card } from '../../components/admin/tableClasses';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Overlay from '../../components/ui/Overlay';
import PageLoader from '../../components/ui/PageLoader';
import ProductImage from '../../components/ui/ProductImage';
import { buttonClasses } from '../../components/ui/buttonClasses';
import { fieldClasses } from '../../components/ui/fieldClasses';

// the only order flow the server allows: placed, packed, shipped, delivered
const NEXT = {
  placed: { to: 'packed', label: 'Mark as packed', icon: PackageCheck },
  packed: { to: 'shipped', label: 'Mark as shipped', icon: Truck },
  shipped: { to: 'delivered', label: 'Mark as delivered', icon: Check },
};

export default function AdminOrderDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { data: order, isLoading, isError } = useQuery({ queryKey: ['admin', 'order', id], queryFn: () => getAdminOrder(id), retry: false });
  const [busy, setBusy] = useState('');
  const [shipping, setShipping] = useState(false);
  const [tracking, setTracking] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (isLoading) return <PageLoader />;
  if (isError || !order) {
    return (
      <AdminPage title="Order not found">
        <EmptyState icon={SearchX} title="We could not find this order">
          <Link to="/admin/orders" className={buttonClasses({ variant: 'primary' })}>
            Back to orders
          </Link>
        </EmptyState>
      </AdminPage>
    );
  }

  const next = NEXT[order.orderStatus];
  const canCancel = CANCELLABLE.includes(order.orderStatus);
  const canMarkPaid = order.paymentMethod === 'cod' && order.paymentStatus === 'pay_on_delivery' && order.orderStatus === 'delivered';
  const customer = order.userId;
  const a = order.shippingAddress;

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'order', id] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  const run = async (name, action, success) => {
    setBusy(name);
    setError('');
    try {
      await action();
      await refresh();
      toast.success(success);
      return true;
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
      return false;
    } finally {
      setBusy('');
    }
  };

  const advance = async (extra = {}) => {
    const ok = await run('status', () => setOrderStatus(id, { status: next.to, ...extra }), `Order marked as ${next.to}`);
    if (ok) setShipping(false);
  };

  const cancel = async () => {
    const ok = await run('cancel', () => cancelAdminOrder(id, reason.trim()), 'Order cancelled and stock restored');
    if (ok) setCancelling(false);
  };

  return (
    <AdminPage
      title={order.orderNumber}
      subtitle={`Placed on ${formatDateTime(order.createdAt)}`}
      actions={
        <>
          <StatusBadge status={order.orderStatus} />
          <Link to="/admin/orders" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All orders
          </Link>
        </>
      }
    >
      {error && <Alert className="mb-6">{error}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section aria-label="Order progress" className={card}>
            <OrderTimeline order={order} />
            {order.trackingReference && (
              <p className="mt-6 text-sm">
                Tracking reference: <strong>{order.trackingReference}</strong>
              </p>
            )}
            {order.orderStatus === 'pending' && (
              <Alert type="warning" className="mt-6">
                Waiting for the customer to pay. The order is cancelled automatically if the payment time runs out.
              </Alert>
            )}
          </section>

          <section aria-label="Items" className={card}>
            <h2 className="font-display text-xl font-bold">Items</h2>
            <ul className="mt-2 divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.variantId} className="flex items-center gap-4 py-4">
                  <div className="w-16 shrink-0 overflow-hidden rounded-xl">
                    <ProductImage src={item.image} name={item.name} alt={item.name} />
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="line-clamp-2 font-semibold">{item.name}</p>
                    <p className="text-mute">
                      {item.color} / Size {item.size} / SKU {item.sku}
                    </p>
                    <p className="text-mute">
                      {formatPrice(item.price)} x {item.quantity}
                    </p>
                  </div>
                  <p className="font-bold">{formatPrice(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section aria-label="Actions" className={`${card} space-y-3`}>
            <h2 className="font-display text-xl font-bold">Actions</h2>
            {next && (
              <Button
                size="lg"
                className="w-full"
                loading={busy === 'status'}
                onClick={() => (next.to === 'shipped' ? setShipping(true) : advance())}
              >
                <next.icon className="h-5 w-5" aria-hidden="true" /> {next.label}
              </Button>
            )}
            {canMarkPaid && (
              <Button variant="secondary" className="w-full" loading={busy === 'paid'} onClick={() => run('paid', () => markCodPaid(id), 'Payment marked as received')}>
                Mark COD payment received
              </Button>
            )}
            {canCancel && (
              <Button variant="danger" className="w-full" onClick={() => setCancelling(true)}>
                Cancel this order
              </Button>
            )}
            {!next && !canCancel && !canMarkPaid && <p className="text-sm text-mute">There is nothing more to do for this order.</p>}
          </section>

          <section aria-label="Customer" className={card}>
            <h2 className="font-display text-xl font-bold">Customer</h2>
            <p className="mt-3 font-semibold">{customer?.name ?? 'Unknown'}</p>
            <p className="text-sm text-mute">{customer?.email}</p>
            {customer?.phone && <p className="text-sm text-mute">{customer.phone}</p>}
          </section>

          <section aria-label="Delivery address" className={card}>
            <h2 className="font-display text-xl font-bold">Delivery address</h2>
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

          <section aria-label="Payment" className={card}>
            <h2 className="font-display text-xl font-bold">Payment</h2>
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
        </div>
      </div>

      <Overlay open={shipping} onClose={() => setShipping(false)} title="Mark as shipped">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            advance(tracking.trim() ? { trackingReference: tracking.trim() } : {});
          }}
          className="space-y-4 p-5"
        >
          <div>
            <label htmlFor="tracking" className="mb-1.5 block text-sm font-semibold">
              Tracking reference (optional)
            </label>
            <input id="tracking" value={tracking} maxLength={100} onChange={(e) => setTracking(e.target.value)} className={fieldClasses(false)} />
            <p className="mt-1.5 text-sm text-mute">The customer sees this on their order page.</p>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShipping(false)}>
              Back
            </Button>
            <Button type="submit" loading={busy === 'status'}>
              Mark as shipped
            </Button>
          </div>
        </form>
      </Overlay>

      <Overlay open={cancelling} onClose={() => setCancelling(false)} title="Cancel this order?">
        <div className="space-y-4 p-5">
          <p className="text-sm text-mute">The items go back into stock. If the customer already paid, the payment is marked as refunded (demo).</p>
          <div>
            <label htmlFor="admin-cancel-reason" className="mb-1.5 block text-sm font-semibold">
              Reason (the customer can see it)
            </label>
            <textarea id="admin-cancel-reason" rows={3} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} className={fieldClasses(false)} />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCancelling(false)}>
              Keep order
            </Button>
            <Button variant="accent" loading={busy === 'cancel'} disabled={reason.trim().length < 3} onClick={cancel}>
              Cancel order
            </Button>
          </div>
        </div>
      </Overlay>
    </AdminPage>
  );
}
