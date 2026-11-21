import { motion } from 'motion/react';

const styles = {
  error: 'border-madder-200 bg-madder-50 text-madder-700',
  success: 'border-leaf-100 bg-leaf-50 text-leaf-700',
  info: 'border-dye-200 bg-dye-50 text-dye-800',
  warning: 'border-turmeric-200 bg-turmeric-50 text-[#7a5200]',
};

export default function Alert({ type = 'error', children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      role={type === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm ${styles[type]} ${className}`}
    >
      {children}
    </motion.div>
  );
}
