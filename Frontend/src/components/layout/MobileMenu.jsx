import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, LogOut, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { getCategories } from '../../api/catalogApi';
import useAuth from '../../hooks/useAuth';
import useUi from '../../hooks/useUi';
import Overlay from '../ui/Overlay';
import { buttonClasses } from '../ui/buttonClasses';

const rowClass = 'flex w-full items-center justify-between rounded-xl px-3 py-3 text-base font-semibold text-ink hover:bg-dye-50';

export default function MobileMenu({ open, onClose }) {
  const { user, logout, isAdmin } = useAuth();
  const { openAssistant } = useUi();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(null);
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: 10 * 60_000 });

  const handleLogout = async () => {
    onClose();
    await logout();
    toast.success('You are logged out');
    navigate('/');
  };

  return (
    <Overlay open={open} onClose={onClose} side="left" title="Menu">
      <nav aria-label="Mobile" className="p-3">
        {categories.map((top) => (
          <div key={top._id}>
            <button
              type="button"
              aria-expanded={expanded === top.slug}
              onClick={() => setExpanded((e) => (e === top.slug ? null : top.slug))}
              className={rowClass}
            >
              {top.name}
              <ChevronDown className={`h-4 w-4 transition ${expanded === top.slug ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            <AnimatePresence initial={false}>
              {expanded === top.slug && (
                <motion.ul
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden pl-3"
                >
                  <li>
                    <Link to={`/shop?gender=${top.gender}`} onClick={onClose} className="block rounded-lg px-3 py-2 text-sm font-semibold text-dye-700">
                      All {top.name.toLowerCase()}
                    </Link>
                  </li>
                  {top.children.map((c) => (
                    <li key={c._id}>
                      <Link to={`/shop?gender=${top.gender}&category=${c.slug}`} onClick={onClose} className="block rounded-lg px-3 py-2 text-sm text-ink hover:bg-dye-50">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        ))}
        {categories.length === 0 &&
          ['men', 'women', 'kids'].map((g) => (
            <Link key={g} to={`/shop?gender=${g}`} onClick={onClose} className={`${rowClass} capitalize`}>
              {g}
            </Link>
          ))}
        <Link to="/shop?offers=true" onClick={onClose} className={`${rowClass} text-madder-600`}>
          Offers
        </Link>
        <Link to="/help" onClick={onClose} className={rowClass}>
          Help and returns
        </Link>
      </nav>

      <div className="space-y-3 border-t border-line p-5">
        <button
          type="button"
          onClick={() => {
            onClose();
            openAssistant();
          }}
          className={buttonClasses({ variant: 'secondary', className: 'w-full' })}
        >
          <Sparkles className="h-4 w-4 text-madder-500" aria-hidden="true" /> Ask the AI stylist
        </button>
        {user ? (
          <>
            <Link to="/account/orders" onClick={onClose} className={buttonClasses({ variant: 'secondary', className: 'w-full' })}>
              My orders
            </Link>
            {isAdmin && (
              <Link to="/admin" onClick={onClose} className={buttonClasses({ variant: 'secondary', className: 'w-full' })}>
                Admin
              </Link>
            )}
            <button type="button" onClick={handleLogout} className={buttonClasses({ variant: 'danger', className: 'w-full' })}>
              <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
            </button>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Link to="/login" onClick={onClose} className={buttonClasses({ variant: 'secondary' })}>
              Log in
            </Link>
            <Link to="/register" onClick={onClose} className={buttonClasses({ variant: 'primary' })}>
              Sign up
            </Link>
          </div>
        )}
      </div>
    </Overlay>
  );
}
