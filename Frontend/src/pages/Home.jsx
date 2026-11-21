import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { ArrowRight, Banknote, RotateCcw, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { getBrands, getCategories } from '../api/catalogApi';
import usePageTitle from '../hooks/usePageTitle';
import useUi from '../hooks/useUi';
import { GENDER_SWATCH } from '../lib/swatches';
import Reveal from '../components/ui/Reveal';
import Swatch from '../components/ui/Swatch';
import { buttonClasses } from '../components/ui/buttonClasses';
import ProductRow from '../components/shop/ProductRow';

const HEADLINE = 'Everyday style for the whole family'.split(' ');

const CARDS = [
  { gender: 'men', label: 'Men', hint: 'Shirts, tees and jeans', pos: 'left-0 top-8 h-[60%] w-[58%]', rotate: -6, delay: 0.25 },
  { gender: 'women', label: 'Women', hint: 'Kurtis, tops and dresses', pos: 'right-0 top-0 h-[54%] w-[52%]', rotate: 5, delay: 0.4 },
  { gender: 'kids', label: 'Kids', hint: 'Sets, frocks and rompers', pos: 'bottom-0 left-[14%] h-[40%] w-[66%]', rotate: 2, delay: 0.55 },
];

const PERKS = [
  { icon: Truck, title: 'Free shipping', text: 'On orders above ₹1,999' },
  { icon: RotateCcw, title: '7-day returns', text: 'Changed your mind? No problem' },
  { icon: Banknote, title: 'Cash on delivery', text: 'Pay when it reaches you' },
  { icon: ShieldCheck, title: 'Safe checkout', text: 'Practice payments, no real money' },
];

function Hero() {
  return (
    <section className="relative overflow-hidden bg-linear-to-br from-dye-50 via-canvas to-madder-50">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-6 lg:px-8 lg:py-20">
        <div className="lg:col-span-6">
          <h1 className="font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl" aria-label={HEADLINE.join(' ')}>
            {HEADLINE.map((word, i) => (
              <span key={i} aria-hidden="true" className="mr-[0.25em] inline-block overflow-hidden align-bottom">
                <motion.span
                  className="inline-block"
                  initial={{ y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.1 + i * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75 }}
            className="mt-6 max-w-lg text-lg text-mute"
          >
            Shirts, kurtis, jeans and kidswear from trusted brands. Free shipping above ₹1,999 and easy 7-day returns.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className={buttonClasses({ variant: 'primary', size: 'lg' })}>
              Shop new arrivals <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link to="/shop?offers=true" className={buttonClasses({ variant: 'secondary', size: 'lg' })}>
              See offers
            </Link>
          </motion.div>
        </div>

        <div className="relative h-[430px] sm:h-[520px] lg:col-span-6" aria-label="Shop by section">
          {CARDS.map((c) => (
            <motion.div
              key={c.gender}
              className={`absolute ${c.pos}`}
              initial={{ opacity: 0, y: 90, rotate: c.rotate * 3, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, rotate: c.rotate, scale: 1 }}
              whileHover={{ rotate: 0, scale: 1.04, zIndex: 10 }}
              transition={{ type: 'spring', stiffness: 110, damping: 16, delay: c.delay }}
            >
              <Link to={`/shop?gender=${c.gender}`} className="block h-full w-full rounded-3xl shadow-lift">
                <Swatch {...GENDER_SWATCH[c.gender]} className="flex h-full w-full flex-col justify-end rounded-3xl p-5 text-white">
                  <span className="absolute inset-0 bg-linear-to-t from-dye-950/75 via-dye-950/10 to-transparent" aria-hidden="true" />
                  <span className="relative font-display text-4xl font-extrabold sm:text-5xl">{c.label}</span>
                  <span className="relative text-sm text-white/90">{c.hint}</span>
                </Swatch>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TypePills() {
  const { data } = useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: 10 * 60_000 });
  if (!data?.length) return null;

  const dot = { men: 'bg-dye-600', women: 'bg-madder-500', kids: 'bg-turmeric-400' };
  return (
    <section aria-label="Shop by type" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <h2 className="font-display text-3xl font-bold tracking-tight">Shop by type</h2>
      <div className="no-scrollbar -mx-4 mt-5 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {data.flatMap((top) =>
          top.children.map((c) => (
            <Link
              key={c._id}
              to={`/shop?gender=${top.gender}&category=${c.slug}`}
              className="group flex shrink-0 items-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold shadow-xs ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-soft hover:ring-dye-300"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${dot[top.gender]}`} aria-hidden="true" />
              <span className="text-mute">{top.name}</span>
              {c.name}
            </Link>
          ))
        )}
      </div>
    </section>
  );
}

function StylistBanner() {
  const { openAssistant } = useUi();
  const bubble = 'rounded-2xl px-4 py-3 text-sm';

  return (
    <section aria-label="AI stylist" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Swatch bg="bg-dye-900" pattern="pattern-dots-fine" className="rounded-[2rem] px-6 py-12 text-white sm:px-12 sm:py-16">
        <div className="relative grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Not sure what to wear? Just ask.</h2>
            <p className="mt-4 max-w-md text-dye-100">
              Tell our AI stylist the occasion, your budget or a color. It picks from what is really in stock, with live prices.
            </p>
            <button type="button" onClick={openAssistant} className={buttonClasses({ variant: 'accent', size: 'lg', className: 'mt-7' })}>
              <Sparkles className="h-5 w-5" aria-hidden="true" /> Ask the AI stylist
            </button>
          </div>
          <div className="space-y-3" aria-hidden="true">
            <motion.p initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }} className={`${bubble} ml-auto w-fit max-w-[85%] bg-white text-ink`}>
              Formal outfit under ₹3,000 for men
            </motion.p>
            <motion.p initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.6 }} className={`${bubble} w-fit max-w-[85%] bg-dye-700`}>
              Here are three pieces that go well together. A crisp shirt, slim jeans and a light jacket.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 1.1 }} className="flex gap-3">
              {['pattern-block bg-dye-500', 'pattern-ikat bg-madder-500', 'pattern-bandhani bg-turmeric-500'].map((c) => (
                <span key={c} className={`${c} h-24 w-20 rounded-2xl ring-2 ring-white/30`} />
              ))}
            </motion.div>
          </div>
        </div>
      </Swatch>
    </section>
  );
}

function Brands() {
  const { data } = useQuery({ queryKey: ['brands'], queryFn: getBrands, staleTime: 10 * 60_000 });
  if (!data?.length) return null;

  return (
    <section aria-label="Brands" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <h2 className="font-display text-3xl font-bold tracking-tight">Brands we carry</h2>
      <ul className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
        {data.map((b) => (
          <li key={b._id}>
            <Link to={`/shop?brand=${b.slug}`} className="font-display text-3xl font-extrabold tracking-tight text-dye-200 transition hover:text-dye-700 sm:text-4xl">
              {b.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home() {
  usePageTitle('');

  return (
    <div className="space-y-20 pb-6">
      <Hero />
      <Reveal>
        <TypePills />
      </Reveal>
      <Reveal>
        <ProductRow title="New arrivals" subtitle="Fresh in this week" params={{ sort: 'newest' }} to="/shop?sort=newest" />
      </Reveal>
      <Reveal>
        <section aria-label="Offers" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Swatch bg="bg-madder-600" pattern="pattern-ikat" className="rounded-[2rem] px-6 py-12 text-white sm:px-12">
            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div>
                <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Deals on everyday basics</h2>
                <p className="mt-2 max-w-md text-madder-100">Shirts, kurtis, jeans and more at lower prices, while stock lasts.</p>
              </div>
              <Link to="/shop?offers=true&sort=discount" className={buttonClasses({ variant: 'dark', size: 'lg' })}>
                Shop the offers <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </Swatch>
        </section>
      </Reveal>
      <Reveal>
        <ProductRow title="Bestsellers" subtitle="What everyone is buying" params={{ bestseller: true }} to="/shop?bestseller=true" />
      </Reveal>
      <Reveal>
        <StylistBanner />
      </Reveal>
      <Reveal>
        <ProductRow title="Featured picks" subtitle="Chosen by our team" params={{ featured: true }} to="/shop?featured=true" />
      </Reveal>
      <Reveal>
        <Brands />
      </Reveal>
      <Reveal>
        <ul className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8" aria-label="Why shop with us">
          {PERKS.map((p) => (
            <li key={p.title} className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-line">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-dye-100 text-dye-700">
                <p.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-display font-bold">{p.title}</span>
                <span className="block text-sm text-mute">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </Reveal>
    </div>
  );
}
