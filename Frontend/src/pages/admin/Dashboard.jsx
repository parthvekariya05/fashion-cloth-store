import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { ArrowRight, Clock, IndianRupee, Package, Plus, Shirt, ShoppingBag, TrendingUp, Truck, Users } from 'lucide-react';
import { getDashboard } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import useAuth from '../../hooks/useAuth';
import { ORDER_STATUS, PAYMENT_STATUS } from '../../lib/constants';
import { formatDate, formatPrice } from '../../lib/format';
import StatusBadge from '../../components/account/StatusBadge';
import AdminPage from '../../components/admin/AdminPage';
import StockAdjustModal from '../../components/admin/StockAdjustModal';
import { card, row, shell, table, td, th } from '../../components/admin/tableClasses';
import Alert from '../../components/ui/Alert';
import AnimatedNumber from '../../components/ui/AnimatedNumber';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { buttonClasses } from '../../components/ui/buttonClasses';

const count = (v) => Math.round(v).toLocaleString('en-IN');

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};

const BAR = {
  pending: 'bg-turmeric-400',
  placed: 'bg-dye-400',
  packed: 'bg-dye-500',
  shipped: 'bg-dye-700',
  delivered: 'bg-leaf-500',
  cancelled: 'bg-madder-400',
  returned: 'bg-gray-400',
};

const ACTIONS = [
  { status: 'placed', label: 'to pack', icon: Package },
  { status: 'packed', label: 'to ship', icon: Truck },
  { status: 'shipped', label: 'on the way', icon: Truck },
  { status: 'pending', label: 'waiting for payment', icon: Clock },
];

function StatCard({ label, value, money, icon: Icon, tone, index }) {
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.07, duration: 0.45, ease: 'easeOut' }} className={`${card} flex items-center gap-4`}>
      <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-white shadow-soft ${tone}`}>
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-mute">{label}</p>
        <p className="truncate font-display text-2xl font-extrabold sm:text-3xl">
          <AnimatedNumber value={value} format={money ? formatPrice : count} />
        </p>
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [hello] = useState(greeting);
  const [restocking, setRestocking] = useState(null);
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: getDashboard });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'stock-low'] });
  };

  const actions = (
    <Link to="/admin/products/new" className={buttonClasses({ variant: 'primary' })}>
      <Plus className="h-4 w-4" aria-hidden="true" /> Add product
    </Link>
  );

  if (isLoading) {
    return (
      <AdminPage title="Dashboard">
        <div role="status" aria-label="Loading the dashboard" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-3xl" />
          ))}
        </div>
      </AdminPage>
    );
  }

  if (isError) {
    return (
      <AdminPage title="Dashboard">
        <Alert>
          {getErrorMessage(error)}{' '}
          <button type="button" className="font-semibold underline" onClick={() => refetch()}>
            Try again
          </button>
        </Alert>
      </AdminPage>
    );
  }

  const stats = [
    { label: 'Revenue (paid orders)', value: data.revenue, money: true, icon: IndianRupee, tone: 'from-dye-600 to-dye-800' },
    { label: 'Orders (not cancelled)', value: data.orders, icon: ShoppingBag, tone: 'from-madder-500 to-madder-700' },
    { label: 'Average order value', value: data.averageOrderValue, money: true, icon: TrendingUp, tone: 'from-leaf-500 to-leaf-700' },
    { label: 'Customers', value: data.customers, icon: Users, tone: 'from-turmeric-400 to-turmeric-600' },
    { label: 'Active products', value: data.activeProducts, icon: Shirt, tone: 'from-dye-400 to-dye-600' },
  ];

  const statusRows = Object.keys(ORDER_STATUS).map((status) => ({ status, value: data.ordersByStatus[status] ?? 0 }));
  const max = Math.max(1, ...statusRows.map((r) => r.value));

  return (
    <AdminPage title={`${hello}, ${user?.name.split(' ')[0] ?? 'there'}`} subtitle="Here is how the store is doing." actions={actions}>
      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((s, i) => (
          <StatCard key={s.label} {...s} index={i} />
        ))}
      </section>

      <section aria-label="Orders that need you" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ACTIONS.map((a, i) => {
          const value = data.ordersByStatus[a.status] ?? 0;
          return (
            <motion.div key={a.status} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + i * 0.06 }}>
              <Link to={`/admin/orders?status=${a.status}`} className={`${card} group flex items-center justify-between !p-5 transition hover:-translate-y-0.5 hover:shadow-lift ${value > 0 && a.status === 'placed' ? 'ring-2 ring-madder-300' : ''}`}>
                <span className="flex items-center gap-3">
                  <a.icon className="h-5 w-5 text-dye-600" aria-hidden="true" />
                  <span>
                    <span className="block font-display text-2xl font-extrabold">{value}</span>
                    <span className="block text-sm text-mute">{value === 1 ? 'order' : 'orders'} {a.label}</span>
                  </span>
                </span>
                <ArrowRight className="h-5 w-5 text-mute transition group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </motion.div>
          );
        })}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-label="Orders by status" className={card}>
          <h2 className="font-display text-xl font-bold">Orders by status</h2>
          <ul className="mt-5 space-y-4">
            {statusRows.map((r, i) => (
              <li key={r.status}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-semibold">{ORDER_STATUS[r.status].label}</span>
                  <span className="text-mute">{r.value}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-dye-50">
                  <motion.div className={`h-full rounded-full ${BAR[r.status]}`} initial={{ width: 0 }} animate={{ width: `${(r.value / max) * 100}%` }} transition={{ delay: 0.2 + i * 0.07, duration: 0.8, ease: 'easeOut' }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Low stock" className={card}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Low stock</h2>
            <Link to="/admin/stock" className="text-sm font-semibold text-dye-700 hover:underline">
              See all
            </Link>
          </div>
          {data.lowStock.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-leaf-50 p-4 text-sm font-semibold text-leaf-700">Everything is well stocked.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {data.lowStock.map((item, i) => (
                <motion.li key={item._id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.05 }} className="flex items-center gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.productName}</p>
                    <p className="text-xs text-mute">
                      {item.color} / Size {item.size} / {item.sku}
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-dye-50">
                      <motion.div className={`h-full rounded-full ${item.available <= 0 ? 'bg-madder-500' : 'bg-turmeric-400'}`} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (Math.max(item.available, 0) / Math.max(item.lowStockThreshold, 1)) * 100)}%` }} transition={{ delay: 0.4 + i * 0.05, duration: 0.6 }} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-display text-lg font-extrabold ${item.available <= 0 ? 'text-madder-600' : ''}`}>{item.available}</p>
                    <p className="text-xs text-mute">left</p>
                  </div>
                  <Button size="sm" variant="secondary" aria-label={`Restock ${item.productName} ${item.color} ${item.size}`} onClick={() => setRestocking(item)}>
                    Restock
                  </Button>
                </motion.li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-label="Recent orders" className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Recent orders</h2>
          <Link to="/admin/orders" className="text-sm font-semibold text-dye-700 hover:underline">
            All orders
          </Link>
        </div>
        <div className={shell}>
          <table className={table}>
            <thead>
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Customer</th>
                <th className={th}>Date</th>
                <th className={th}>Total</th>
                <th className={th}>Payment</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-mute">
                    No orders yet.
                  </td>
                </tr>
              )}
              {data.recentOrders.map((o) => (
                <tr key={o._id} className={row}>
                  <td className={td}>
                    <Link to={`/admin/orders/${o._id}`} className="font-semibold text-dye-700 hover:underline">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className={td}>{o.userId?.name ?? 'Unknown'}</td>
                  <td className={`${td} text-mute`}>{formatDate(o.createdAt)}</td>
                  <td className={`${td} font-semibold`}>{formatPrice(o.total)}</td>
                  <td className={`${td} text-mute`}>{PAYMENT_STATUS[o.paymentStatus]}</td>
                  <td className={td}>
                    <StatusBadge status={o.orderStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <StockAdjustModal key={restocking?._id ?? 'none'} variant={restocking} productName={restocking?.productName} onClose={() => setRestocking(null)} onDone={refresh} />
    </AdminPage>
  );
}
