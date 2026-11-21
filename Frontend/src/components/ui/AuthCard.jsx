import { motion } from 'motion/react';
import Swatch from './Swatch';

// Two columns on large screens: a printed-textile panel on the left and the form on the right.
export default function AuthCard({ title, subtitle, children, footer, aside = 'Everyday style for the whole family.' }) {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-5xl items-center px-4 py-10 sm:py-14">
      <div className="grid w-full overflow-hidden rounded-3xl bg-white shadow-lift ring-1 ring-line md:grid-cols-5">
        <Swatch bg="bg-dye-800" pattern="pattern-bandhani" className="hidden p-8 text-white md:col-span-2 md:flex md:flex-col md:justify-end">
          <div className="absolute inset-0 bg-linear-to-t from-dye-950/80 via-dye-900/20 to-transparent" aria-hidden="true" />
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="relative font-display text-3xl font-bold leading-tight"
          >
            {aside}
          </motion.p>
        </Swatch>
        <div className="p-6 sm:p-10 md:col-span-3">
          <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-mute">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-7 text-center text-sm text-mute">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
