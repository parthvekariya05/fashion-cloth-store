import { motion } from 'motion/react';

// An empty screen is an invitation to act: say what is missing and what to do next.
export default function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center"
    >
      <div className="pattern-bandhani relative mb-6 grid h-24 w-24 place-items-center rounded-3xl bg-dye-700 [--p:rgb(255_255_255/0.35)]">
        {Icon && <Icon className="h-10 w-10 text-white" aria-hidden="true" />}
      </div>
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      {text && <p className="mt-2 text-mute">{text}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </motion.div>
  );
}
