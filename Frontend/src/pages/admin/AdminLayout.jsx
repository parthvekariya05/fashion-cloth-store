import { Suspense, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { motion } from 'motion/react';
import { Boxes, ClipboardList, LayoutDashboard, LogOut, Menu, ScrollText, Shirt, Store, Tags } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import Overlay from '../../components/ui/Overlay';
import PageLoader from '../../components/ui/PageLoader';
import Swatch from '../../components/ui/Swatch';

const NAV = [
  { to: '/admin', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/products', label: 'Products', icon: Shirt },
  { to: '/admin/stock', label: 'Stock', icon: Boxes },
  { to: '/admin/catalog', label: 'Brands and categories', icon: Tags },
  { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
];

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    onNavigate?.();
    await logout();
    toast.success('You are logged out');
    navigate('/');
  };

  return (
    <Swatch bg="bg-dye-950" pattern="pattern-dots-fine" moving={false} className="flex h-full flex-col text-white">
      <div className="relative flex h-full flex-col p-5">
        <Link to="/admin" onClick={onNavigate} className="flex items-center gap-3">
          <span className="pattern-bandhani grid h-10 w-10 place-items-center rounded-xl bg-dye-600 font-display text-xl font-extrabold [--p:rgb(255_197_61/0.5)]">F</span>
          <span>
            <span className="block font-display text-lg font-extrabold leading-tight">Fashion Cloth</span>
            <span className="block text-xs text-dye-200">Admin panel</span>
          </span>
        </Link>

        <nav aria-label="Admin" className="mt-8 flex-1 space-y-1">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={onNavigate} className={({ isActive }) => `relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors ${isActive ? 'text-white' : 'text-dye-200 hover:text-white'}`}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="admin-nav-pill" className="absolute inset-0 rounded-xl bg-dye-700 shadow-soft" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                  <item.icon className="relative h-5 w-5" aria-hidden="true" />
                  <span className="relative">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <Link to="/" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-dye-200 transition hover:bg-white/10 hover:text-white">
            <Store className="h-5 w-5" aria-hidden="true" /> View the store
          </Link>
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-turmeric-400 font-bold text-ink">{user?.name.charAt(0).toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="truncate text-xs text-dye-200">{user?.email}</p>
            </div>
            <button type="button" aria-label="Log out" onClick={handleLogout} className="grid h-9 w-9 place-items-center rounded-full text-dye-200 transition hover:bg-white/10 hover:text-white">
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </Swatch>
  );
}

export default function AdminLayout() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[70] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:shadow-lift">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button type="button" aria-label="Open admin menu" onClick={() => setMenuOpen(true)} className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-line hover:bg-dye-50">
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="font-display text-lg font-extrabold">Admin panel</span>
        <Link to="/" aria-label="View the store" className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-line hover:bg-dye-50">
          <Store className="h-5 w-5" aria-hidden="true" />
        </Link>
      </header>
      <Overlay open={menuOpen} onClose={() => setMenuOpen(false)} side="left" title="Menu" className="!bg-dye-950">
        <div className="h-[calc(100vh-4.5rem)]">
          <SidebarContent onNavigate={() => setMenuOpen(false)} />
        </div>
      </Overlay>

      <motion.main id="admin-main" key={pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }} className="lg:pl-64">
        <Suspense fallback={<PageLoader />}>{outlet}</Suspense>
      </motion.main>
    </div>
  );
}
