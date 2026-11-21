import { Suspense, useEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { motion } from 'motion/react';
import AnnouncementBar from './AnnouncementBar';
import Header from './Header';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import AssistantWidget from '../assistant/AssistantWidget';
import PageLoader from '../ui/PageLoader';

export default function Layout() {
  const { pathname } = useLocation();
  const outlet = useOutlet();

  // start at the top of the page after every navigation
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[70] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:shadow-lift"
      >
        Skip to content
      </a>
      <AnnouncementBar />
      <Header />
      <motion.main
        id="main"
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="flex-1"
      >
        <Suspense fallback={<PageLoader />}>{outlet}</Suspense>
      </motion.main>
      <Footer />
      <CartDrawer />
      <AssistantWidget />
    </div>
  );
}
