import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Check, RotateCcw, SearchX, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { getProduct } from '../api/catalogApi';
import { getErrorMessage, statusOf } from '../api/client';
import useCart from '../hooks/useCart';
import usePageTitle from '../hooks/usePageTitle';
import useUi from '../hooks/useUi';
import Accordion from '../components/ui/Accordion';
import Alert from '../components/ui/Alert';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Price from '../components/ui/Price';
import QuantityStepper from '../components/ui/QuantityStepper';
import Skeleton from '../components/ui/Skeleton';
import Stars from '../components/ui/Stars';
import { buttonClasses } from '../components/ui/buttonClasses';
import Gallery from '../components/product/Gallery';
import SizeGuideModal from '../components/product/SizeGuideModal';
import VariantPicker from '../components/product/VariantPicker';
import { ProductGrid } from '../components/shop/ProductGrid';

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading product" className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
      <Skeleton className="aspect-[4/5] rounded-3xl" />
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-4/5" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24" />
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem, busy } = useCart();
  const { openCart } = useUi();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProduct(slug),
    retry: false,
  });

  const [pickedColor, setPickedColor] = useState(null);
  const [pickedSize, setPickedSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [shake, setShake] = useState(0);
  const [added, setAdded] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  usePageTitle(data?.product.name ?? 'Product');

  if (isLoading) return <DetailSkeleton />;

  if (isError) {
    const notFound = statusOf(error) === 404;
    return (
      <EmptyState icon={SearchX} title={notFound ? 'We could not find that product' : 'Something went wrong'} text={notFound ? 'It may have been removed or the link is wrong.' : getErrorMessage(error)}>
        <Link to="/shop" className={buttonClasses({ variant: 'primary' })}>
          Browse all clothing
        </Link>
      </EmptyState>
    );
  }

  const { product, variants, options, sizeGuide, related } = data;

  // the first color that still has something in stock is chosen for the customer
  const defaultColor = options.colors.find((c) => variants.some((v) => v.color === c.name && v.available > 0))?.name ?? options.colors[0]?.name;
  const color = pickedColor ?? defaultColor;
  const sizeVariant = variants.find((v) => v.color === color && v.size === pickedSize);
  const size = sizeVariant && sizeVariant.available > 0 ? pickedSize : null; // a size that sold out in this color is dropped
  const variant = size ? sizeVariant : null;
  const maxQty = Math.min(variant?.available ?? 1, 10);
  const quantity = Math.min(qty, maxQty);

  const needSize = () => {
    setShake((n) => n + 1);
    toast.error('Please choose a size first');
  };

  const handleAdd = async () => {
    if (!variant) return needSize();
    const cart = await addItem(variant._id, quantity);
    if (cart) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
      openCart();
    }
  };

  const handleBuyNow = async () => {
    if (!variant) return needSize();
    const cart = await addItem(variant._id, quantity);
    if (cart) navigate('/checkout');
  };

  const crumbs = [
    { label: 'Home', to: '/' },
    { label: product.gender.charAt(0).toUpperCase() + product.gender.slice(1), to: `/shop?gender=${product.gender}` },
    { label: product.category.name, to: `/shop?gender=${product.gender}&category=${product.category.slug}` },
    { label: product.name },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Gallery images={product.images} name={product.name} />
        </div>

        <div>
          <Link to={`/shop?brand=${product.brand.slug}`} className="text-sm font-semibold text-dye-700 hover:underline">
            {product.brand.name}
          </Link>
          <h1 className="mt-1 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
          <div className="mt-3">
            <Stars value={product.ratingAvg} count={product.ratingCount} />
          </div>
          <Price price={product.salePrice} mrp={product.mrp} discountPercent={product.discountPercent} size="lg" className="mt-4" />
          <p className="mt-1 text-sm text-mute">Free shipping above ₹1,999. Cash on delivery available.</p>

          <div className="mt-8">
            {product.inStock ? (
              <VariantPicker
                options={options}
                variants={variants}
                color={color}
                size={size}
                variant={variant}
                shakeCount={shake}
                onColor={setPickedColor}
                onSize={setPickedSize}
                onSizeGuide={sizeGuide ? () => setGuideOpen(true) : undefined}
              />
            ) : (
              <Alert type="warning">This product is sold out right now.</Alert>
            )}
          </div>

          {product.inStock && (
            <div className="mt-8 space-y-4">
              <div className="flex items-center gap-4">
                <QuantityStepper value={quantity} max={maxQty} onChange={setQty} disabled={!variant || busy} />
                {variant && variant.available <= 10 && variant.available > 0 && (
                  <span className="text-sm font-semibold text-madder-600">Max {variant.available} for this size</span>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <motion.button
                  type="button"
                  onClick={handleAdd}
                  disabled={busy}
                  whileTap={{ scale: 0.97 }}
                  className={buttonClasses({ variant: added ? 'dark' : 'primary', size: 'lg' })}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={added ? 'added' : 'add'}
                      initial={{ y: 12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -12, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="inline-flex items-center gap-2"
                    >
                      {added ? <Check className="h-5 w-5" aria-hidden="true" /> : <ShoppingBag className="h-5 w-5" aria-hidden="true" />}
                      {added ? 'Added to cart' : 'Add to cart'}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
                <Button size="lg" variant="secondary" onClick={handleBuyNow} disabled={busy}>
                  Buy now
                </Button>
              </div>
            </div>
          )}

          <ul className="mt-8 grid gap-3 rounded-2xl bg-dye-50 p-5 text-sm sm:grid-cols-3">
            <li className="flex items-center gap-2.5">
              <Truck className="h-5 w-5 shrink-0 text-dye-600" aria-hidden="true" /> Delivery in about 5 days
            </li>
            <li className="flex items-center gap-2.5">
              <RotateCcw className="h-5 w-5 shrink-0 text-dye-600" aria-hidden="true" /> 7-day returns
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-dye-600" aria-hidden="true" /> Safe checkout
            </li>
          </ul>

          <div className="mt-8">
            <Accordion
              items={[
                { title: 'About this product', defaultOpen: true, content: <p className="whitespace-pre-line">{product.description || 'No description yet.'}</p> },
                ...(product.careInstructions ? [{ title: 'Care instructions', content: <p className="whitespace-pre-line">{product.careInstructions}</p> }] : []),
                { title: 'Delivery and returns', content: <p>Flat ₹99 shipping, free on orders above ₹1,999. You can return an item within 7 days of delivery. See the help page for details.</p> },
              ]}
            />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-label="You may also like" className="mt-20">
          <h2 className="mb-6 font-display text-3xl font-bold tracking-tight">You may also like</h2>
          <ProductGrid products={related.slice(0, 4)} />
        </section>
      )}

      <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} guide={sizeGuide} />
    </div>
  );
}
