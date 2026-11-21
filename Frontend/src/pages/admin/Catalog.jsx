import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import { Pencil, Plus } from 'lucide-react';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { createBrand, createCategory, listAdminBrands, listAdminCategories, updateBrand, updateCategory } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/client';
import AdminPage from '../../components/admin/AdminPage';
import ImageUploader from '../../components/admin/ImageUploader';
import Tabs from '../../components/admin/Tabs';
import Toggle from '../../components/admin/Toggle';
import { card, row, shell, table, td, th } from '../../components/admin/tableClasses';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Overlay from '../../components/ui/Overlay';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import { fieldClasses } from '../../components/ui/fieldClasses';

const TABS = [
  { value: 'brands', label: 'Brands' },
  { value: 'categories', label: 'Categories' },
];

const brandSchema = z.object({
  name: z.string().trim().min(2, 'Enter the brand name').max(60, 'Too long'),
  description: z.string().trim().max(500, 'Too long (500 characters at most)'),
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Enter the category name').max(60, 'Too long'),
  gender: z.string(),
  parentId: z.string(),
  sortOrder: z.string().regex(/^\d+$/, 'Enter a number').refine((v) => Number(v) <= 1000, 'At most 1000'),
});

function BrandForm({ initial, onClose, onSaved }) {
  const editing = Boolean(initial?._id);
  const [logo, setLogo] = useState(initial?.logo?.url ? [initial.logo] : []);
  const [active, setActive] = useState(initial?.isActive ?? true);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(brandSchema), defaultValues: { name: initial?.name ?? '', description: initial?.description ?? '' } });

  const onSubmit = async (v) => {
    setServerError('');
        // a logo that was removed is sent as null, so the server clears it
    const logoField = logo[0]
      ? { logo: { url: logo[0].url, ...(logo[0].publicId && { publicId: logo[0].publicId }) } }
      : initial?.logo?.url
        ? { logo: null }
        : {};
    const payload = { name: v.name, description: v.description, isActive: active, ...logoField };
    try {
      if (editing) await updateBrand(initial._id, payload);
      else await createBrand(payload);
      toast.success(editing ? 'Brand saved' : 'Brand added');
      onSaved();
      onClose();
    } catch (error) {
      const fields = Object.entries(getFieldErrors(error)).filter(([f]) => f in v);
      fields.forEach(([field, message]) => setError(field, { type: 'server', message }));
      if (fields.length === 0) setServerError(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 p-5">
      {serverError && <Alert>{serverError}</Alert>}
      <Input label="Brand name" error={errors.name?.message} {...register('name')} />
      <div>
        <label htmlFor="brand-description" className="mb-1.5 block text-sm font-semibold">
          Description
        </label>
        <textarea id="brand-description" rows={3} className={fieldClasses(Boolean(errors.description))} {...register('description')} />
        {errors.description && <p role="alert" className="mt-1.5 text-sm text-madder-600">{errors.description.message}</p>}
      </div>
      <ImageUploader label="Logo" images={logo} onChange={setLogo} max={1} />
      <div className="flex items-center justify-between rounded-2xl bg-dye-50 p-4">
        <span className="text-sm font-semibold">Show this brand in the store</span>
        <Toggle checked={active} label="Brand active" onChange={setActive} />
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {editing ? 'Save brand' : 'Add brand'}
        </Button>
      </div>
    </form>
  );
}

function BrandsTab() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['admin', 'brands'], queryFn: listAdminBrands });
  const [editing, setEditing] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'brands'] });
    queryClient.invalidateQueries({ queryKey: ['brands'] });
    queryClient.invalidateQueries({ queryKey: ['filter-options'] });
  };

  const toggle = async (brand) => {
    setTogglingId(brand._id);
    try {
      await updateBrand(brand._id, { isActive: !brand.isActive });
      refresh();
      toast.success(brand.isActive ? `${brand.name} is hidden from the store` : `${brand.name} is visible again`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  if (isLoading) return <Skeleton className="h-56 rounded-3xl" />;
  if (isError) return <Alert>{getErrorMessage(error)}</Alert>;

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing({})}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add brand
        </Button>
      </div>
      <div className={shell}>
        <table className={table}>
          <thead>
            <tr>
              <th className={th}>Brand</th>
              <th className={th}>Description</th>
              <th className={th}>In the store</th>
              <th className={`${th} text-right`}>Edit</th>
            </tr>
          </thead>
          <tbody>
            {data.map((b, i) => (
              <motion.tr key={b._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }} className={row}>
                <td className={td}>
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-xs text-mute">{b.slug}</p>
                </td>
                <td className={`${td} max-w-sm text-mute`}>{b.description || '-'}</td>
                <td className={td}>
                  <Toggle checked={b.isActive} disabled={togglingId === b._id} label={`${b.name} active`} onChange={() => toggle(b)} />
                </td>
                <td className={`${td} text-right`}>
                  <button type="button" aria-label={`Edit ${b.name}`} onClick={() => setEditing(b)} className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-dye-100 hover:text-ink">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <Overlay open={editing !== null} onClose={() => setEditing(null)} title={editing?._id ? 'Edit brand' : 'Add a brand'} width="max-w-xl">
        {editing !== null && <BrandForm key={editing._id ?? 'new'} initial={editing} onClose={() => setEditing(null)} onSaved={refresh} />}
      </Overlay>
    </>
  );
}

function CategoryForm({ initial, tops, onClose, onSaved }) {
  const editing = Boolean(initial?._id);
  const [active, setActive] = useState(initial?.isActive ?? true);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: initial?.name ?? '', gender: initial?.gender ?? '', parentId: initial?.parentId ?? '', sortOrder: String(initial?.sortOrder ?? 0) },
  });

  const onSubmit = async (v) => {
    setServerError('');
    const payload = { name: v.name, ...(v.gender && { gender: v.gender }), parentId: v.parentId || null, sortOrder: Number(v.sortOrder), isActive: active };
    try {
      if (editing) await updateCategory(initial._id, payload);
      else await createCategory(payload);
      toast.success(editing ? 'Category saved' : 'Category added');
      onSaved();
      onClose();
    } catch (error) {
      const fields = Object.entries(getFieldErrors(error)).filter(([f]) => f in v);
      fields.forEach(([field, message]) => setError(field, { type: 'server', message }));
      if (fields.length === 0) setServerError(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 p-5">
      {serverError && <Alert>{serverError}</Alert>}
      <Input label="Category name" error={errors.name?.message} {...register('name')} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Belongs under" {...register('parentId')}>
          <option value="">Nothing (a top-level group)</option>
          {tops.filter((t) => t._id !== initial?._id).map((t) => (
            <option key={t._id} value={t._id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Select label="For" {...register('gender')}>
          <option value="">Not set</option>
          <option value="men">Men</option>
          <option value="women">Women</option>
          <option value="kids">Kids</option>
          <option value="unisex">Unisex</option>
        </Select>
      </div>
      <Input label="Sort order" inputMode="numeric" hint="Smaller numbers come first" error={errors.sortOrder?.message} {...register('sortOrder')} />
      <div className="flex items-center justify-between rounded-2xl bg-dye-50 p-4">
        <span className="text-sm font-semibold">Show this category in the store</span>
        <Toggle checked={active} label="Category active" onChange={setActive} />
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {editing ? 'Save category' : 'Add category'}
        </Button>
      </div>
    </form>
  );
}

function CategoriesTab() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['admin', 'categories'], queryFn: listAdminCategories });
  const [editing, setEditing] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const toggle = async (category) => {
    setTogglingId(category._id);
    try {
      await updateCategory(category._id, { isActive: !category.isActive });
      refresh();
      toast.success(category.isActive ? `${category.name} is hidden from the store` : `${category.name} is visible again`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  if (isLoading) return <Skeleton className="h-56 rounded-3xl" />;
  if (isError) return <Alert>{getErrorMessage(error)}</Alert>;

  const tops = data.filter((c) => !c.parentId);

  const line = (c, child) => (
    <li key={c._id} className={`flex items-center gap-4 py-3 ${child ? 'pl-6' : ''}`}>
      <div className="min-w-0 flex-1">
        <p className={child ? 'font-medium' : 'font-display text-lg font-bold'}>{c.name}</p>
        <p className="text-xs text-mute">
          {c.slug}
          {c.gender ? ` / ${c.gender}` : ''}
        </p>
      </div>
      {!c.isActive && <Badge tone="gray">Hidden</Badge>}
      <Toggle checked={c.isActive} disabled={togglingId === c._id} label={`${c.name} active`} onChange={() => toggle(c)} />
      <button type="button" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)} className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-dye-100 hover:text-ink">
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  );

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing({})}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add category
        </Button>
      </div>
      <div className="space-y-5">
        {tops.map((top, i) => (
          <motion.section key={top._id} aria-label={top.name} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className={card}>
            <ul className="divide-y divide-line">
              {line(top, false)}
              {data.filter((c) => c.parentId === top._id).map((c) => line(c, true))}
            </ul>
          </motion.section>
        ))}
      </div>
      <Overlay open={editing !== null} onClose={() => setEditing(null)} title={editing?._id ? 'Edit category' : 'Add a category'} width="max-w-xl">
        {editing !== null && <CategoryForm key={editing._id ?? 'new'} initial={editing} tops={tops} onClose={() => setEditing(null)} onSaved={refresh} />}
      </Overlay>
    </>
  );
}

export default function Catalog() {
  const [tab, setTab] = useState('brands');

  return (
    <AdminPage title="Brands and categories" subtitle="Hide a brand or category to take it out of the store without deleting it.">
      <Tabs id="catalog" label="Catalog sections" tabs={TABS} value={tab} onChange={setTab} />
      <div className="mt-6">{tab === 'brands' ? <BrandsTab /> : <CategoriesTab />}</div>
    </AdminPage>
  );
}
