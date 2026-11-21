import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Boxes, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { getLowStock, listMovements, resyncStock } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import { formatDateTime } from '../../lib/format';
import AdminPage from '../../components/admin/AdminPage';
import StockAdjustModal from '../../components/admin/StockAdjustModal';
import Tabs from '../../components/admin/Tabs';
import { row, shell, table, td, th } from '../../components/admin/tableClasses';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Overlay from '../../components/ui/Overlay';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';

const TABS = [
  { value: 'low', label: 'Low stock' },
  { value: 'history', label: 'Stock history' },
];

const MOVE_LABEL = { sale: 'Sold', cancel: 'Order cancelled', return: 'Returned', adjustment: 'Adjusted', restock: 'Restocked' };
const MOVE_TONE = { sale: 'indigo', cancel: 'green', return: 'amber', adjustment: 'gray', restock: 'green' };

function LowStock({ onChange }) {
  const [target, setTarget] = useState(null);
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['admin', 'stock-low'], queryFn: getLowStock });

  if (isLoading) return <Skeleton className="h-64 rounded-3xl" />;
  if (isError) return <Alert>{getErrorMessage(error)}</Alert>;
  if (data.length === 0) return <EmptyState icon={Boxes} title="Everything is well stocked" text="Items show up here when only a few pieces are left." />;

  return (
    <>
      <div className={shell}>
        <table className={table}>
          <thead>
            <tr>
              <th className={th}>Product</th>
              <th className={th}>Variant</th>
              <th className={th}>In stock</th>
              <th className={th}>Reserved</th>
              <th className={th}>Available</th>
              <th className={th}>Warning at</th>
              <th className={`${th} text-right`}>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item, i) => (
              <motion.tr key={item._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }} className={row}>
                <td className={td}>
                  <Link to={`/admin/products/${item.productId}`} className="font-semibold text-dye-700 hover:underline">
                    {item.productName}
                  </Link>
                </td>
                <td className={`${td} text-mute`}>
                  {item.color} / Size {item.size}
                  <br />
                  <span className="text-xs">{item.sku}</span>
                </td>
                <td className={td}>{item.stock}</td>
                <td className={`${td} text-mute`}>{item.reservedStock}</td>
                <td className={td}>{item.available <= 0 ? <Badge tone="red">Sold out</Badge> : <Badge tone="amber">{item.available} left</Badge>}</td>
                <td className={`${td} text-mute`}>{item.lowStockThreshold}</td>
                <td className={`${td} text-right`}>
                  <Button size="sm" variant="secondary" aria-label={`Change stock of ${item.productName} ${item.color} ${item.size}`} onClick={() => setTarget(item)}>
                    Change stock
                  </Button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <StockAdjustModal key={target?._id ?? 'none'} variant={target} productName={target?.productName} onClose={() => setTarget(null)} onDone={onChange} />
    </>
  );
}

function History() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, isPlaceholderData } = useQuery({
    queryKey: ['admin', 'movements', page],
    queryFn: () => listMovements({ page, limit: 20 }),
    placeholderData: keepPreviousData,
  });

  if (isLoading) return <Skeleton className="h-64 rounded-3xl" />;
  if (isError) return <Alert>{getErrorMessage(error)}</Alert>;
  if (data.movements.length === 0) return <EmptyState icon={Boxes} title="No stock changes yet" text="Every sale, cancel and stock change is recorded here." />;

  return (
    <>
      <div className={`${shell} transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}>
        <table className={table}>
          <thead>
            <tr>
              <th className={th}>When</th>
              <th className={th}>Item</th>
              <th className={th}>What happened</th>
              <th className={th}>Change</th>
              <th className={th}>Stock after</th>
              <th className={th}>Reason</th>
              <th className={th}>By</th>
            </tr>
          </thead>
          <tbody>
            {data.movements.map((m, i) => (
              <motion.tr key={m._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 12) * 0.02 }} className={row}>
                <td className={`${td} whitespace-nowrap text-mute`}>{formatDateTime(m.createdAt)}</td>
                <td className={td}>
                  {m.variantId ? (
                    <>
                      <span className="font-semibold">{m.variantId.sku}</span>
                      <br />
                      <span className="text-xs text-mute">
                        {m.variantId.color} / Size {m.variantId.size}
                      </span>
                    </>
                  ) : (
                    <span className="text-mute">Removed variant</span>
                  )}
                </td>
                <td className={td}>
                  <Badge tone={MOVE_TONE[m.type]}>{MOVE_LABEL[m.type] ?? m.type}</Badge>
                </td>
                <td className={`${td} font-display text-base font-extrabold ${m.quantity > 0 ? 'text-leaf-600' : 'text-madder-600'}`}>
                  {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                </td>
                <td className={td}>{m.stockAfter ?? '-'}</td>
                <td className={`${td} max-w-56 text-mute`}>{m.reason || '-'}</td>
                <td className={`${td} text-mute`}>{m.adminId?.name ?? 'Customer order'}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination pagination={data.pagination} onPage={setPage} />
    </>
  );
}

export default function AdminStock() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('low');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'stock-low'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'movements'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  const recalculate = async () => {
    setBusy(true);
    try {
      toast.success(await resyncStock());
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      setConfirming(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminPage
      title="Stock"
      subtitle="Watch what is running out and see every change."
      actions={
        <Button variant="secondary" onClick={() => setConfirming(true)}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Recalculate totals
        </Button>
      }
    >
      <Tabs id="stock" label="Stock sections" tabs={TABS} value={tab} onChange={setTab} />
      <div className="mt-6">{tab === 'low' ? <LowStock onChange={refresh} /> : <History />}</div>

      <Overlay open={confirming} onClose={() => setConfirming(false)} title="Recalculate stock totals?">
        <div className="space-y-5 p-5">
          <p className="text-sm text-mute">This re-counts the available stock of every product from its variants. It is safe, and only needed if a product shows the wrong stock.</p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={recalculate}>
              Recalculate
            </Button>
          </div>
        </div>
      </Overlay>
    </AdminPage>
  );
}
