import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { fieldClasses } from '../ui/fieldClasses';

// Type a word and press Enter (or comma) to add it as a tag
export default function TagInput({ label, tags, onChange, max = 20, hint }) {
  const id = useId();
  const [text, setText] = useState('');

  const add = () => {
    const tag = text.trim().toLowerCase().slice(0, 30);
    if (tag && !tags.includes(tag) && tags.length < max) onChange([...tags, tag]);
    setText('');
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        value={text}
        className={fieldClasses(false)}
        placeholder="Type a tag and press Enter"
        onChange={(e) => setText(e.target.value.replace(',', ''))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add();
          } else if (e.key === 'Backspace' && !text && tags.length) {
            onChange(tags.slice(0, -1));
          }
        }}
        onBlur={add}
      />
      {hint && <p className="mt-1.5 text-sm text-mute">{hint}</p>}
      <ul className="mt-2 flex flex-wrap gap-2" aria-label="Added tags">
        <AnimatePresence initial={false}>
          {tags.map((tag) => (
            <motion.li key={tag} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="flex items-center gap-1 rounded-full bg-dye-100 py-1 pl-3 pr-1.5 text-sm font-semibold text-dye-800">
              {tag}
              <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(tags.filter((t) => t !== tag))} className="grid h-5 w-5 place-items-center rounded-full hover:bg-dye-200">
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
