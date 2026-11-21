import { motion } from 'motion/react';

// Pill tabs with a highlight that slides to the chosen tab. "id" must be different for each set of tabs on a page.
export default function Tabs({ id, tabs, value, onChange, label = 'Sections' }) {
  return (
    <div role="tablist" aria-label={label} className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1 shadow-xs ring-1 ring-line">
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className="relative whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors"
          >
            {active && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-full bg-dye-700 shadow-soft" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className={`relative flex items-center gap-2 ${active ? 'text-white' : 'text-ink hover:text-dye-700'}`}>
              {tab.label}
              {tab.count !== undefined && tab.count !== null && (
                <span className={`rounded-full px-1.5 py-0.5 text-xs ${active ? 'bg-white/20' : 'bg-dye-100 text-dye-800'}`}>{tab.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
