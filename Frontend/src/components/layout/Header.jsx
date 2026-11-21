import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, ShoppingBag, Sparkles } from 'lucide-react';
import useCart from '../../hooks/useCart';
import useUi from '../../hooks/useUi';
import { buttonClasses } from '../ui/buttonClasses';
import AccountMenu from './AccountMenu';
import MegaMenu from './MegaMenu';
import MobileMenu from './MobileMenu';
import SearchBox from './SearchBox';

function Logo() {
  return (
    <Link to="/" aria-label="Fashion Cloth Store, home" className="flex shrink-0 items-center gap-2.5">
      <span className="pattern-bandhani grid h-10 w-10 place-items-center rounded-xl bg-dye-700 font-display text-xl font-extrabold text-white [--p:rgb(255_197_61/0.5)]">
        F
      </span>
      <span className="hidden font-display text-xl font-extrabold tracking-tight sm:block">Fashion Cloth Store</span>
    </Link>
  );
}

function CartButton() {
  const { itemCount } = useCart();
  const { openCart } = useUi();

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Open cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
      className="relative grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-line transition hover:bg-dye-50 hover:ring-dye-300"
    >
      <ShoppingBag className="h-5 w-5" aria-hidden="true" />
      <AnimatePresence>
        {itemCount > 0 && (
          <motion.span
            key={itemCount}
            initial={{ scale: 0.3 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 14 }}
            className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-madder-500 px-1 text-[11px] font-bold text-white"
          >
            {itemCount}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { openAssistant } = useUi();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="relative">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-3 px-4 sm:px-6 lg:gap-6 lg:px-8">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-line hover:bg-dye-50 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <Logo />
          <MegaMenu />
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden w-56 xl:block xl:w-72">
              <SearchBox />
            </div>
            <button type="button" onClick={openAssistant} className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
              <Sparkles className="h-4 w-4 text-madder-500" aria-hidden="true" />
              <span className="hidden sm:inline">AI stylist</span>
            </button>
            <div className="hidden lg:block">
              <AccountMenu />
            </div>
            <CartButton />
          </div>
        </div>
        {/* search for smaller screens */}
        <div className="px-4 pb-3 sm:px-6 xl:hidden">
          <SearchBox />
        </div>
      </div>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}
