import { Link } from 'react-router-dom';

const year = new Date().getFullYear();

const columns = [
  {
    title: 'Shop',
    links: [
      { to: '/shop?gender=men', label: 'Men' },
      { to: '/shop?gender=women', label: 'Women' },
      { to: '/shop?gender=kids', label: 'Kids' },
      { to: '/shop?offers=true', label: 'Offers' },
    ],
  },
  {
    title: 'Help',
    links: [
      { to: '/help', label: 'Shipping and returns' },
      { to: '/help#faq', label: 'Questions and answers' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { to: '/account/orders', label: 'Orders' },
      { to: '/account/addresses', label: 'Addresses' },
      { to: '/cart', label: 'Cart' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-20 bg-dye-950 text-dye-100">
      <div className="pattern-ikat h-3 bg-dye-700 [--p:rgb(255_197_61/0.7)]" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div>
          <p className="font-display text-2xl font-extrabold text-white">Fashion Cloth Store</p>
          <p className="mt-3 max-w-xs text-sm text-dye-200">
            Everyday clothes for men, women and kids from trusted brands, delivered across India.
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="font-display text-base font-bold text-white">{col.title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-dye-200 transition hover:text-turmeric-300">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-dye-300">
        &copy; {year} Fashion Cloth Store. This is a demo project and no real payments are taken.
      </div>
    </footer>
  );
}
