import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { PackageOpen } from 'lucide-react';
import { listOrders } from '../../api/orderApi';
import { getErrorMessage } from '../../api/client';
import Alert from '../../components/ui/Alert';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import { buttonClasses } from '../../components/ui/buttonClasses';
import OrderCard from '../../components/account/OrderCard';

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['orders', page],
    queryFn: () => listOrders({ page, limit: 8 }),
    placeholderData: keepPreviousData,
  });

  if (isLoading) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading orders">
        <Skeleton className="h-36 rounded-3xl" />
        <Skeleton className="h-36 rounded-3xl" />
      </div>
    );
  }
  if (isError) return <Alert>{getErrorMessage(error)}</Alert>;

  if (data.orders.length === 0) {
    return (
      <EmptyState icon={PackageOpen} title="No orders yet" text="When you place an order it will show up here.">
        <Link to="/shop" className={buttonClasses({ variant: 'primary' })}>
          Start shopping
        </Link>
      </EmptyState>
    );
  }

  return (
    <div>
      <ul className="space-y-4" aria-label="Your orders">
        {data.orders.map((order, i) => (
          <OrderCard key={order._id} order={order} index={i} />
        ))}
      </ul>
      <Pagination
        pagination={data.pagination}
        onPage={(n) => {
          setParams(n === 1 ? {} : { page: n });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
