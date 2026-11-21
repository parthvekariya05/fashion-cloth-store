import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, SearchX } from 'lucide-react';
import { getOrder, payDemo } from '../api/orderApi';
import { getErrorMessage } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';
import { PAYMENT_METHOD } from '../lib/constants';
import { formatPrice } from '../lib/format';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import PageLoader from '../components/ui/PageLoader';
import { buttonClasses } from '../components/ui/buttonClasses';

const WINDOW_SECONDS = 15 * 60;
const RING = 2 * Math.PI * 54;

const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

// A practice payment screen: nothing here talks to a bank and no money moves.
export default function PayDemo() {
  usePageTitle('Payment (demo)');
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: order, isLoading, isError } = useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id), retry: false });
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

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
  if (order.paymentStatus === 'paid' || order.paymentMethod === 'cod') return <Navigate to={`/order-success/${id}`} replace />;

  const closed = order.orderStatus !== 'pending';
  const remaining = order.payBy ? Math.max(0, Math.floor((new Date(order.payBy).getTime() - now) / 1000)) : 0;
  const expired = !closed && remaining === 0;

  const pay = async (outcome) => {
    setBusy(outcome);
    setMessage('');
    try {
      await payDemo(id, outcome);
      await queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/order-success/${id}`, { replace: true });
    } catch (error) {
      setMessage(getErrorMessage(error));
      queryClient.invalidateQueries({ queryKey: ['order', id] });
    } finally {
      setBusy(null);
    }
  };

  if (closed || expired) {
    return (
      <EmptyState icon={SearchX} title={closed ? 'This order is closed' : 'Payment time is over'} text={closed ? 'It can no longer be paid.' : 'The items were released. Please place the order again.'}>
        <Link to="/cart" className={buttonClasses({ variant: 'primary' })}>
          Back to cart
        </Link>
      </EmptyState>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="overflow-hidden rounded-3xl bg-white shadow-lift ring-1 ring-line">
        <div className="pattern-bandhani bg-dye-800 px-6 py-5 text-white">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Lock className="h-4 w-4" aria-hidden="true" /> Demo payment, no real money is charged
          </p>
        </div>
        <div className="p-6 text-center sm:p-8">
          <div className="relative mx-auto h-36 w-36">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r="54" fill="none" stroke="var(--color-dye-100)" strokeWidth="8" />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke={remaining < 120 ? 'var(--color-madder-500)' : 'var(--color-dye-600)'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={RING}
                style={{ strokeDashoffset: RING * (1 - remaining / WINDOW_SECONDS), transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <div>
                <p className="font-display text-3xl font-extrabold" aria-live="off">
                  {clock(remaining)}
                </p>
                <p className="text-xs text-mute">left to pay</p>
              </div>
            </div>
          </div>

          <p className="mt-6 text-sm text-mute">
            Order {order.orderNumber} via {PAYMENT_METHOD[order.paymentMethod]}
          </p>
          <p className="font-display text-4xl font-extrabold">{formatPrice(order.total)}</p>

          {message && (
            <Alert className="mt-5 text-left">{message}</Alert>
          )}

          <div className="mt-6 space-y-3">
            <Button size="lg" className="w-full" loading={busy === 'success'} disabled={busy !== null} onClick={() => pay('success')}>
              Pay {formatPrice(order.total)} now
            </Button>
            <Button variant="secondary" className="w-full" loading={busy === 'failure'} disabled={busy !== null} onClick={() => pay('failure')}>
              Try a failed payment
            </Button>
            <Link to={`/account/orders/${id}`} className="block text-sm font-semibold text-dye-700 hover:underline">
              Pay later from my orders
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
