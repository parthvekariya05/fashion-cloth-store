import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, LogOut, MapPin, Package, ShieldCheck, User } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import { buttonClasses } from '../ui/buttonClasses';

const itemClass = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-dye-50';

export default function AccountMenu() {
  const { user, loading, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (loading) return <div className="skeleton h-10 w-28 rounded-full" aria-hidden="true" />;

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link to="/login" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
          Log in
        </Link>
        <Link to="/register" className={buttonClasses({ variant: 'primary', size: 'sm' })}>
          Sign up
        </Link>
      </div>
    );
  }

  const firstName = user.name.split(' ')[0];
  const close = () => setOpen(false);

  const handleLogout = async () => {
    close();
    await logout();
    toast.success('You are logged out');
    navigate('/');
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 ring-1 ring-line transition hover:ring-dye-300"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-dye-700 text-sm font-bold text-white">
          {firstName.charAt(0).toUpperCase()}
        </span>
        <span className="text-sm font-semibold">Hi, {firstName}</span>
        <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 w-60 origin-top-right rounded-2xl bg-white p-2 shadow-lift ring-1 ring-line"
          >
            <p className="truncate px-3 py-2 text-xs text-mute">{user.email}</p>
            <Link role="menuitem" to="/account/orders" onClick={close} className={itemClass}>
              <Package className="h-4 w-4 text-dye-600" aria-hidden="true" /> My orders
            </Link>
            <Link role="menuitem" to="/account/addresses" onClick={close} className={itemClass}>
              <MapPin className="h-4 w-4 text-dye-600" aria-hidden="true" /> Addresses
            </Link>
            <Link role="menuitem" to="/account/profile" onClick={close} className={itemClass}>
              <User className="h-4 w-4 text-dye-600" aria-hidden="true" /> Profile
            </Link>
            {isAdmin && (
              <Link role="menuitem" to="/admin" onClick={close} className={itemClass}>
                <ShieldCheck className="h-4 w-4 text-madder-500" aria-hidden="true" /> Admin
              </Link>
            )}
            <button type="button" role="menuitem" onClick={handleLogout} className={`${itemClass} mt-1 border-t border-line text-madder-600`}>
              <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
