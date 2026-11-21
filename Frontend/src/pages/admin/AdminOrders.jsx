import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { ClipboardList, Search, X } from 'lucide-react';
import { listAdminOrders } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import { PAYMENT_METHOD, PAYMENT_STATUS } from '../../lib/constants';
import { formatDate, formatPrice } from '../../lib/format';
import StatusBadge from '../../components/account/StatusBadge';
import AdminPage from '../../components/admin/AdminPage';
import Tabs from '../../components/admin/Tabs';
import { row, shell, table, td, th } from '../../components/admin/tableClasses';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import { fieldClasses } from '../../components/ui/fieldClasses';

const TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Waiting for payment' },
  { value: 'placed', label: 'To pack' },
  { value: 'packed', label: 'To ship' },
  { value: 'shipped', label: 'On the way' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAY_TONE = { paid: 'green', pay_on_delivery: 'amber', pending: 'amber', failed: 'red', refunded: 'gray' };

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const status = params.get('status') || '';
  const paymentStatus = params.get('paymentStatus') || '';
  const q = params.get('q') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [search, setSearch] = useState(q);

  const apiParams = { page, limit: 15, ...(status && { status }), ...(paymentStatus && { paymentStatus }), ...(q && { q }) };
  const { data, isLoading, isError, error, isPlaceholderData } = useQuery({
    queryKey: ['admin', 'orders', apiParams],
    queryFn: () => listAdminOrders(apiParams),
    placeholderData: keepPreviousData,
  });

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, String(value)) : next.delete(key)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  return (
    <AdminPage title="Orders" subtitle="Pack, ship and track every order.">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs id="orders" label="Order status" tabs={TABS} value={status} onChange={(v) => update({ status: v })} />
        <div className="flex flex-wrap items-center gap-3">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              update({ q: search.trim() });
            }}
            className="relative"
          >
            <label htmlFor="order-search" className="sr-only">
              Search by order number
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
            <input id="order-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order number" className={`${fieldClasses(false)} w-48 !rounded-full pl-9 pr-9`} />
            {q && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('');
                  update({ q: '' });
                }}
                className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-mute hover:bg-dye-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </form>
          <Select hideLabel label="Payment status" value={paymentStatus} onChange={(e) => update({ paymentStatus: e.target.value })} className="w-48">
            <option value="">Any payment</option>
            {Object.entries(PAYMENT_STATUS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div role="status" aria-label="Loading orders" className="space-y-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-14 rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <Alert>{getErrorMessage(error)}</Alert>
        ) : data.orders.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No orders found" text="Try another tab or search.">
            <Button variant="secondary" onClick={() => setParams(new URLSearchParams())}>
              Show all orders
            </Button>
          </EmptyState>
        ) : (
          <>
            <div className={`${shell} transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}>
              <table className={table}>
                <thead>
                  <tr>
                    <th className={th}>Order</th>
                    <th className={th}>Customer</th>
                    <th className={th}>Date</th>
                    <th className={th}>Items</th>
                    <th className={th}>Total</th>
                    <th className={th}>Payment</th>
                    <th className={th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((o, i) => (
                    <motion.tr key={o._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }} className={`${row} cursor-pointer`} onClick={() => navigate(`/admin/orders/${o._id}`)}>
                      <td className={td}>
                        <Link to={`/admin/orders/${o._id}`} onClick={(e) => e.stopPropagation()} className="font-semibold text-dye-700 hover:underline">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className={td}>
                        <p className="font-semibold">{o.userId?.name ?? 'Unknown'}</p>
                        <p className="text-xs text-mute">{o.userId?.email}</p>
                      </td>
                      <td className={`${td} text-mute`}>{formatDate(o.createdAt)}</td>
                      <td className={td}>{o.items.reduce((n, item) => n + item.quantity, 0)}</td>
                      <td className={`${td} font-semibold`}>{formatPrice(o.total)}</td>
                      <td className={td}>
                        <p className="text-xs text-mute">{PAYMENT_METHOD[o.paymentMethod]}</p>
                        <Badge tone={PAY_TONE[o.paymentStatus]}>{PAYMENT_STATUS[o.paymentStatus]}</Badge>
                      </td>
                      <td className={td}>
                        <StatusBadge status={o.orderStatus} />
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} onPage={(n) => update({ page: n })} />
          </>
        )}
      </div>
    </AdminPage>
  );
}
