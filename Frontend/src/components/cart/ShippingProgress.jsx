import { motion } from 'motion/react';
import { Truck } from 'lucide-react';
import { FREE_SHIPPING_ABOVE, } from '../../lib/constants';
import { formatPrice } from '../../lib/format';

// "Add ₹400 more for free shipping" with a bar that fills as the cart grows
export default function ShippingProgress({ subtotal, threshold }) {
  const goal = threshold || FREE_SHIPPING_ABOVE;
  const left = Math.max(0, goal - subtotal);
  const percent = Math.min(100, Math.round((subtotal / goal) * 100));

  return (
    <div className="rounded-2xl bg-dye-50 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-dye-900">
        <Truck className="h-4 w-4 text-dye-600" aria-hidden="true" />
        {left === 0 ? 'You get free shipping on this order' : `Add ${formatPrice(left)} more to get free shipping`}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-dye-200" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Progress to free shipping">
        <motion.div
          className="h-full rounded-full bg-linear-to-r from-dye-500 to-madder-400"
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}
