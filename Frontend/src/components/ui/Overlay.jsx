import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

// One accessible dialog used for modals, side drawers and bottom sheets.
const SIDES = {
  center: {
    wrap: 'items-center justify-center p-4',
    panel: 'w-full max-w-lg max-h-[90vh] rounded-3xl',
    initial: { opacity: 0, y: 28, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: 16, scale: 0.98 },
  },
  right: {
    wrap: '',
    panel: 'ml-auto h-full w-full max-w-md',
    initial: { x: '100%' },
    animate: { x: 0 },
    exit: { x: '100%' },
  },
  left: {
    wrap: '',
    panel: 'mr-auto h-full w-full max-w-sm',
    initial: { x: '-100%' },
    animate: { x: 0 },
    exit: { x: '-100%' },
  },
  bottom: {
    wrap: '',
    panel: 'mt-auto max-h-[88vh] w-full rounded-t-3xl',
    initial: { y: '100%' },
    animate: { y: 0 },
    exit: { y: '100%' },
  },
};

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export default function Overlay({ open, onClose, title, side = 'center', children, className = '', width }) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  const titleId = useId();
  const config = SIDES[side];

  useEffect(() => {
    closeRef.current = onClose;
  });

  // while open: lock page scroll, close on Escape, keep Tab inside the dialog, give focus back afterwards
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const onKey = (event) => {
      if (event.key === 'Escape') {
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = panelRef.current?.querySelectorAll(FOCUSABLE);
      if (!items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = originalOverflow;
      previous?.focus?.();
    };
  }, [open]);

  // rendered on <body> so no parent (like a blurred header) can trap it
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={`fixed inset-0 z-[60] flex ${config.wrap}`}>
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-dye-950/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : 'Dialog'}
            tabIndex={-1}
            initial={config.initial}
            animate={config.animate}
            exit={config.exit}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            className={`relative flex flex-col bg-white shadow-2xl focus:outline-none ${config.panel} ${width || ''} ${className}`}
          >
            {title && (
              <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
                <h2 id={titleId} className="font-display text-xl font-bold">
                  {title}
                </h2>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={onClose}
                  className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-dye-100 hover:text-ink"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
