import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ExternalLink, SearchX } from 'lucide-react';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { createProduct, getAdminProduct, listAdminBrands, listAdminCategories, updateProduct } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import { formatPrice } from '../../lib/format';
import AdminPage from '../../components/admin/AdminPage';
import ImageUploader from '../../components/admin/ImageUploader';
import TagInput from '../../components/admin/TagInput';
import Toggle from '../../components/admin/Toggle';
import VariantsPanel from '../../components/admin/VariantsPanel';
import { card } from '../../components/admin/tableClasses';
import Alert from '../../components/ui/Alert';
import AnimatedNumber from '../../components/ui/AnimatedNumber';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Input from '../../components/ui/Input';
import PageLoader from '../../components/ui/PageLoader';
import ProductImage from '../../components/ui/ProductImage';
import Select from '../../components/ui/Select';
import { buttonClasses } from '../../components/ui/buttonClasses';
import { fieldClasses } from '../../components/ui/fieldClasses';

// numbers are typed as text, checked here, and turned into numbers when saving
const productSchema = z.object({
  name: z.string().trim().min(2, 'Enter the product name').max(150, 'The name is too long'),
  description: z.string().trim().max(3000, 'Too long (3000 characters at most)'),
  careInstructions: z.string().trim().max(1000, 'Too long (1000 characters at most)'),
  brandId: z.string().min(1, 'Choose a brand'),
  categoryId: z.string().min(1, 'Choose a category'),
  gender: z.enum(['men', 'women', 'kids', 'unisex']),
  mrp: z.string().regex(/^\d+$/, 'Enter the price as a whole number').refine((v) => Number(v) >= 1 && Number(v) <= 1000000, 'The price must be between 1 and 10,00,000'),
  discountPercent: z.string().regex(/^\d+$/, 'Enter a number from 0 to 90').refine((v) => Number(v) <= 90, 'The discount can be 90% at most'),
  status: z.enum(['draft', 'active', 'archived']),
  isFeatured: z.boolean(),
  isBestseller: z.boolean(),
  seoTitle: z.string().trim().max(70, 'At most 70 characters'),
  seoDescription: z.string().trim().max(160, 'At most 160 characters'),
});

const idOf = (v) => (v && typeof v === 'object' ? v._id : v) ?? '';

function Section({ title, hint, children }) {
  return (
    <section aria-label={title} className={card}>
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {hint && <p className="mt-1 text-sm text-mute">{hint}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function ProductEditor({ product, variants }) {
  const editing = Boolean(product);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const brands = useQuery({ queryKey: ['admin', 'brands'], queryFn: listAdminBrands, staleTime: 5 * 60_000 });
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: listAdminCategories, staleTime: 5 * 60_000 });

  const [images, setImages] = useState(product?.images ?? []);
  const [tags, setTags] = useState(product?.tags ?? []);
  const [problems, setProblems] = useState([]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product?.name ?? '',
      description: product?.description ?? '',
      careInstructions: product?.careInstructions ?? '',
      brandId: idOf(product?.brandId),
      categoryId: idOf(product?.categoryId),
      gender: product?.gender ?? 'men',
      mrp: String(product?.mrp ?? ''),
      discountPercent: String(product?.discountPercent ?? 0),
      status: product?.status ?? 'draft',
      isFeatured: product?.isFeatured ?? false,
      isBestseller: product?.isBestseller ?? false,
      seoTitle: product?.seo?.title ?? '',
      seoDescription: product?.seo?.description ?? '',
    },
  });

  const all = categories.data ?? [];
  const tops = all.filter((c) => !c.parentId);
  const leaves = all.filter((c) => c.parentId);

  // the price the customer will see: the server works it out the same way
  const [mrpText, discountText, featured, bestseller, status, name] = useWatch({
    control,
    name: ['mrp', 'discountPercent', 'isFeatured', 'isBestseller', 'status', 'name'],
  });
  const mrp = Number(mrpText) || 0;
  const discount = Math.min(Number(discountText) || 0, 90);
  const salePrice = Math.round(mrp * (1 - discount / 100));

  const categoryField = register('categoryId');

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    if (product) queryClient.invalidateQueries({ queryKey: ['admin', 'product', product._id] });
  };

  const onSubmit = async (v) => {
    setProblems([]);
    if (v.status === 'active' && images.length === 0) {
      setProblems(['An active product needs at least one picture.']);
      return;
    }
    const payload = {
      name: v.name,
      description: v.description,
      careInstructions: v.careInstructions,
      brandId: v.brandId,
      categoryId: v.categoryId,
      gender: v.gender,
      images: images.map(({ url, publicId, alt }) => ({ url, ...(publicId && { publicId }), ...(alt && { alt }) })),
      mrp: Number(v.mrp),
      discountPercent: Number(v.discountPercent),
      tags,
      isFeatured: v.isFeatured,
      isBestseller: v.isBestseller,
      status: v.status,
      seo: { title: v.seoTitle, description: v.seoDescription },
    };
    try {
      if (editing) {
        await updateProduct(product._id, payload);
        invalidate();
        toast.success('Product saved');
      } else {
        const created = await createProduct(payload);
        invalidate();
        toast.success('Product created. Now add its sizes and colors.');
        navigate(`/admin/products/${created._id}`, { replace: true });
      }
    } catch (error) {
      const details = error?.response?.data?.details;
      setProblems(Array.isArray(details) && details.length ? details.map((d) => d.message) : [getErrorMessage(error)]);
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <AdminPage
      title={editing ? product.name : 'New product'}
      subtitle={editing ? 'Edit the details, pictures and stock.' : 'Fill in the details. You add sizes and colors after saving.'}
      actions={
        <>
          {editing && product.status === 'active' && (
            <Link to={`/product/${product.slug}`} className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> View in store
            </Link>
          )}
          <Link to="/admin/products" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All products
          </Link>
        </>
      }
    >
      {problems.length > 0 && (
        <Alert className="mb-6">
          <p className="font-semibold">Please fix this before saving:</p>
          <ul className="mt-1 list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate aria-label="Product details">
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <Section title="Basic details">
              <Input label="Product name" error={errors.name?.message} {...register('name')} />
              <div>
                <label htmlFor="description" className="mb-1.5 block text-sm font-semibold">
                  Description
                </label>
                <textarea id="description" rows={5} className={fieldClasses(Boolean(errors.description))} {...register('description')} />
                {errors.description && <p role="alert" className="mt-1.5 text-sm text-madder-600">{errors.description.message}</p>}
                <p className="mt-1.5 text-sm text-mute">Plain text only. HTML tags are removed.</p>
              </div>
              <div>
                <label htmlFor="care" className="mb-1.5 block text-sm font-semibold">
                  Care instructions
                </label>
                <textarea id="care" rows={3} className={fieldClasses(Boolean(errors.careInstructions))} {...register('careInstructions')} />
                {errors.careInstructions && <p role="alert" className="mt-1.5 text-sm text-madder-600">{errors.careInstructions.message}</p>}
              </div>
            </Section>

            <Section title="Pictures" hint="The first picture is the main one. Customers see it on every product card.">
              <ImageUploader images={images} onChange={setImages} max={8} />
            </Section>

            <Section title="Price">
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="MRP (full price, in rupees)" inputMode="numeric" error={errors.mrp?.message} {...register('mrp')} />
                <Input label="Discount (percent)" inputMode="numeric" hint="0 to 90" error={errors.discountPercent?.message} {...register('discountPercent')} />
              </div>
              <p className="rounded-2xl bg-dye-50 p-4 text-sm">
                Customers will pay <strong className="font-display text-lg">{formatPrice(salePrice)}</strong>
                {discount > 0 && <span className="text-mute"> ({discount}% off {formatPrice(mrp)})</span>}. The server calculates the price; it can never be set from here.
              </p>
            </Section>

            <Section title="Where it belongs">
              <div className="grid gap-5 sm:grid-cols-2">
                <Select label="Brand" error={errors.brandId?.message} {...register('brandId')}>
                  <option value="">Choose a brand</option>
                  {(brands.data ?? []).map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                      {b.isActive ? '' : ' (hidden)'}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Category"
                  error={errors.categoryId?.message}
                  {...categoryField}
                  onChange={(e) => {
                    categoryField.onChange(e);
                    const chosen = leaves.find((c) => c._id === e.target.value);
                    if (chosen?.gender) setValue('gender', chosen.gender); // the gender follows the category
                  }}
                >
                  <option value="">Choose a category</option>
                  {tops.map((top) => (
                    <optgroup key={top._id} label={top.name}>
                      {leaves.filter((c) => c.parentId === top._id).map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
                <Select label="For" {...register('gender')}>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="kids">Kids</option>
                  <option value="unisex">Unisex</option>
                </Select>
              </div>
              <TagInput label="Tags" tags={tags} onChange={setTags} hint="Words customers might search for, like cotton, slim or printed." />
            </Section>

            <Section title="Search engines" hint="Optional. How this product looks in Google results.">
              <Input label="Page title" error={errors.seoTitle?.message} {...register('seoTitle')} />
              <Input label="Page description" error={errors.seoDescription?.message} {...register('seoDescription')} />
            </Section>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start" aria-label="Preview and publishing">
            <div className={`${card} overflow-hidden !p-0`}>
              <ProductImage src={images[0]?.url} name={name || 'New product'} alt="Main picture preview" ratio="aspect-[4/5]" />
              <div className="p-5">
                <p className="line-clamp-2 font-semibold">{name || 'Product name'}</p>
                <p className="mt-1 font-display text-2xl font-extrabold">
                  <AnimatedNumber value={salePrice} />
                </p>
                {discount > 0 && <p className="text-sm text-mute line-through">{formatPrice(mrp)}</p>}
              </div>
            </div>

            <div className={`${card} space-y-5`}>
              <Select label="Status" {...register('status')}>
                <option value="draft">Draft (hidden)</option>
                <option value="active">Active (in the store)</option>
                <option value="archived">Archived (hidden)</option>
              </Select>
              {status === 'active' ? <Badge tone="green">Customers can see this</Badge> : <Badge tone="amber">Customers cannot see this</Badge>}
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">Featured on the home page</span>
                <Toggle checked={featured} label="Featured" onChange={(v) => setValue('isFeatured', v, { shouldDirty: true })} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">Mark as bestseller</span>
                <Toggle checked={bestseller} label="Bestseller" onChange={(v) => setValue('isBestseller', v, { shouldDirty: true })} />
              </div>
              <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
                {editing ? 'Save changes' : 'Create product'}
              </Button>
            </div>
          </aside>
        </div>
      </form>

      {editing ? (
        <VariantsPanel productId={product._id} productName={product.name} variants={variants} onChanged={invalidate} />
      ) : (
        <p className="mt-8 rounded-3xl bg-dye-50 p-6 text-center text-sm text-mute">Save the product first. After that you can add its sizes and colors, with stock for each.</p>
      )}
    </AdminPage>
  );
}

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const { data, isLoading, isError } = useQuery({ queryKey: ['admin', 'product', id], queryFn: () => getAdminProduct(id), enabled: !isNew, retry: false });

  if (!isNew && isLoading) return <PageLoader />;
  if (!isNew && (isError || !data)) {
    return (
      <AdminPage title="Product not found">
        <EmptyState icon={SearchX} title="We could not find this product">
          <Link to="/admin/products" className={buttonClasses({ variant: 'primary' })}>
            Back to products
          </Link>
        </EmptyState>
      </AdminPage>
    );
  }

  return <ProductEditor key={data?.product._id ?? 'new'} product={data?.product} variants={data?.variants ?? []} />;
}
