import { motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { TIMELINE_STEPS } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

// placed -> packed -> shipped -> delivered, with the time each step happened
export default function OrderTimeline({ order }) {
  const reached = new Map(order.statusHistory.map((h) => [h.status, h.at]));
  const cancelled = order.orderStatus === 'cancelled';
  const lastIndex = TIMELINE_STEPS.reduce((last, step, i) => (reached.has(step.key) ? i : last), -1);
  const percent = lastIndex <= 0 ? 0 : (lastIndex / (TIMELINE_STEPS.length - 1)) * 100;

  return (
    <div>
      <ol className="relative grid grid-cols-4 gap-2">
        <div className="absolute left-[12.5%] right-[12.5%] top-5 h-1 rounded-full bg-dye-100" aria-hidden="true">
          <motion.div
            className={`h-full rounded-full ${cancelled ? 'bg-madder-400' : 'bg-linear-to-r from-dye-500 to-leaf-500'}`}
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </div>
        {TIMELINE_STEPS.map((step, i) => {
          const done = i <= lastIndex;
          const current = i === lastIndex && !cancelled && order.orderStatus !== 'delivered';
          return (
            <li key={step.key} className="relative flex flex-col items-center text-center" aria-current={current ? 'step' : undefined}>
              <motion.span
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.12 * i, type: 'spring', stiffness: 380, damping: 18 }}
                className={`relative z-10 grid h-10 w-10 place-items-center rounded-full ring-4 ring-white ${
                  done ? 'bg-dye-700 text-white' : 'bg-dye-100 text-dye-300'
                }`}
              >
                {done ? <Check className="h-5 w-5" aria-hidden="true" /> : <span className="h-2.5 w-2.5 rounded-full bg-current" />}
                {current && <span className="absolute inset-0 animate-ping rounded-full bg-dye-400/40" aria-hidden="true" />}
              </motion.span>
              <p className={`mt-2 text-xs font-semibold sm:text-sm ${done ? 'text-ink' : 'text-mute'}`}>{step.label}</p>
              {reached.has(step.key) && <p className="text-[11px] text-mute sm:text-xs">{formatDateTime(reached.get(step.key))}</p>}
            </li>
          );
        })}
      </ol>
      {cancelled && (
        <p className="mt-6 flex items-start gap-2 rounded-xl bg-madder-50 px-4 py-3 text-sm font-semibold text-madder-700">
          <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Cancelled on {formatDateTime(order.cancelledAt)}
            {order.cancelReason ? `. Reason: ${order.cancelReason}` : ''}
          </span>
        </p>
      )}
    </div>
  );
}
