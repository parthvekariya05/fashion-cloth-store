import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Archive, ExternalLink, Pencil, Plus, RotateCcw, Search, Shirt, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { archiveProduct, listAdminBrands, listAdminCategories, listAdminProducts, updateProduct } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import { formatPrice } from '../../lib/format';
import AdminPage from '../../components/admin/AdminPage';
import { row, shell, table, td, th } from '../../components/admin/tableClasses';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Overlay from '../../components/ui/Overlay';
import Pagination from '../../components/ui/Pagination';
import ProductImage from '../../components/ui/ProductImage';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import { buttonClasses } from '../../components/ui/buttonClasses';
import { fieldClasses } from '../../components/ui/fieldClasses';

const STATUS_TONE = { active: 'green', draft: 'amber', archived: 'gray' };

export default function AdminProducts() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const q = params.get('q') || '';
  const status = params.get('status') || '';
  const brandId = params.get('brandId') || '';
  const categoryId = params.get('categoryId') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [search, setSearch] = useState(q);
  const [archiving, setArchiving] = useState(null);
  const [busy, setBusy] = useState(false);

  const brands = useQuery({ queryKey: ['admin', 'brands'], queryFn: listAdminBrands, staleTime: 5 * 60_000 });
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: listAdminCategories, staleTime: 5 * 60_000 });

  const apiParams = { page, limit: 12, ...(q && { q }), ...(status && { status }), ...(brandId && { brandId }), ...(categoryId && { categoryId }) };
  const { data, isLoading, isError, error, isPlaceholderData } = useQuery({
    queryKey: ['admin', 'products', apiParams],
    queryFn: () => listAdminProducts(apiParams),
    placeholderData: keepPreviousData,
  });

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, String(value)) : next.delete(key)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });

  const archive = async () => {
    setBusy(true);
    try {
      await archiveProduct(archiving._id);
      await refresh();
      toast.success('Product archived. It is hidden from the store.');
      setArchiving(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const restore = async (product) => {
    try {
      await updateProduct(product._id, { status: 'draft' });
      await refresh();
      toast.success('Restored as a draft. Set it to Active to show it in the store.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const parentName = new Map((categories.data ?? []).map((c) => [c._id, c.name]));
  const leafCategories = (categories.data ?? []).filter((c) => c.parentId);

  return (
    <AdminPage
      title="Products"
      subtitle="Everything you sell."
      actions={
        <Link to="/admin/products/new" className={buttonClasses({ variant: 'primary' })}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add product
        </Link>
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: search.trim() });
          }}
          className="relative"
        >
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
          <input id="product-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or tag" className={`${fieldClasses(false)} w-60 !rounded-full pl-9 pr-9`} />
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
        <Select hideLabel label="Status" value={status} onChange={(e) => update({ status: e.target.value })} className="w-40">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Select>
        <Select hideLabel label="Brand" value={brandId} onChange={(e) => update({ brandId: e.target.value })} className="w-44">
          <option value="">Any brand</option>
          {(brands.data ?? []).map((b) => (
            <option key={b._id} value={b._id}>
              {b.name}
            </option>
          ))}
        </Select>
        <Select hideLabel label="Category" value={categoryId} onChange={(e) => update({ categoryId: e.target.value })} className="w-52">
          <option value="">Any category</option>
          {leafCategories.map((c) => (
            <option key={c._id} value={c._id}>
              {parentName.get(c.parentId)} / {c.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div role="status" aria-label="Loading products" className="space-y-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <Alert>{getErrorMessage(error)}</Alert>
        ) : data.products.length === 0 ? (
          <EmptyState icon={Shirt} title="No products found" text="Try other filters, or add your first product.">
            <Link to="/admin/products/new" className={buttonClasses({ variant: 'primary' })}>
              Add product
            </Link>
          </EmptyState>
        ) : (
          <>
            <div className={`${shell} transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}>
              <table className={table}>
                <thead>
                  <tr>
                    <th className={th}>Product</th>
                    <th className={th}>Category</th>
                    <th className={th}>Price</th>
                    <th className={th}>In stock</th>
                    <th className={th}>Status</th>
                    <th className={`${th} text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.map((p, i) => (
                    <motion.tr key={p._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }} className={`${row} cursor-pointer`} onClick={() => navigate(`/admin/products/${p._id}`)}>
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <div className="w-12 shrink-0 overflow-hidden rounded-lg">
                            <ProductImage src={p.images?.[0]?.url} name={p.name} alt="" />
                          </div>
                          <div className="min-w-0">
                            <Link to={`/admin/products/${p._id}`} onClick={(e) => e.stopPropagation()} className="line-clamp-1 font-semibold text-dye-700 hover:underline">
                              {p.name}
                            </Link>
                            <p className="text-xs text-mute">{p.brandId?.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`${td} text-mute`}>{p.categoryId?.name}</td>
                      <td className={td}>
                        <p className="font-semibold">{formatPrice(p.salePrice)}</p>
                        {p.mrp > p.salePrice && <p className="text-xs text-mute line-through">{formatPrice(p.mrp)}</p>}
                      </td>
                      <td className={td}>
                        {p.totalStock === 0 ? <Badge tone="red">Sold out</Badge> : p.totalStock <= 10 ? <Badge tone="amber">{p.totalStock} left</Badge> : <span className="font-semibold">{p.totalStock}</span>}
                      </td>
                      <td className={td}>
                        <Badge tone={STATUS_TONE[p.status]} className="capitalize">
                          {p.status}
                        </Badge>
                      </td>
                      <td className={`${td} text-right`} onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1">
                          {p.status === 'active' && (
                            <Link to={`/product/${p.slug}`} aria-label={`View ${p.name} in the store`} className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-dye-100 hover:text-ink">
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          )}
                          <Link to={`/admin/products/${p._id}`} aria-label={`Edit ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-dye-100 hover:text-ink">
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Link>
                          {p.status === 'archived' ? (
                            <button type="button" aria-label={`Restore ${p.name}`} onClick={() => restore(p)} className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-leaf-50 hover:text-leaf-600">
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            </button>
                          ) : (
                            <button type="button" aria-label={`Archive ${p.name}`} onClick={() => setArchiving(p)} className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-madder-50 hover:text-madder-600">
                              <Archive className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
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

      <Overlay open={archiving !== null} onClose={() => setArchiving(null)} title="Archive this product?">
        <div className="space-y-5 p-5">
          <p className="text-sm text-mute">
            <strong className="text-ink">{archiving?.name}</strong> disappears from the store. Old orders are not affected, and you can restore it later.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setArchiving(null)}>
              Keep it
            </Button>
            <Button variant="accent" loading={busy} onClick={archive}>
              Archive
            </Button>
          </div>
        </div>
      </Overlay>
    </AdminPage>
  );
}
