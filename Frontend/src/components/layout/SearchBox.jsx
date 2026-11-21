import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Search } from 'lucide-react';
import { getSuggestions } from '../../api/catalogApi';
import useDebounce from '../../hooks/useDebounce';
import { clearRecentSearches, readRecentSearches, saveRecentSearch } from '../../lib/storage';

export default function SearchBox({ onDone }) {
  const navigate = useNavigate();
  const wrapRef = useRef(null);
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const term = useDebounce(value.trim(), 250);

  const { data: suggestions = [] } = useQuery({
    queryKey: ['suggestions', term],
    queryFn: () => getSuggestions(term),
    enabled: term.length >= 2,
    staleTime: 5 * 60_000,
  });

  // recent searches are read each time the box opens
  const recent = useMemo(() => (open ? readRecentSearches() : []), [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const finish = () => {
    setOpen(false);
    setValue('');
    onDone?.();
  };

  const search = (text) => {
    const q = text.trim();
    if (!q) return;
    saveRecentSearch(q);
    finish();
    navigate(`/shop?q=${encodeURIComponent(q)}`);
  };

  const typing = value.trim().length >= 2;
  const showRecent = open && !typing && recent.length > 0;
  const showSuggestions = open && typing && term === value.trim() && suggestions.length > 0;

  return (
    <div ref={wrapRef} className="relative">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(value);
        }}
      >
        <label htmlFor="site-search" className="sr-only">
          Search products
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
          <input
            id="site-search"
            type="search"
            value={value}
            autoComplete="off"
            placeholder="Search kurtis, shirts, jeans"
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setOpen(true)}
            className="w-full rounded-full border border-line bg-dye-50/60 py-2.5 pl-10 pr-4 text-sm text-ink transition placeholder:text-mute/70 hover:border-dye-300 focus:border-dye-600 focus:bg-white"
          />
        </div>
      </form>

      <AnimatePresence>
        {(showRecent || showSuggestions) && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl bg-white p-2 shadow-lift ring-1 ring-line"
          >
            {showRecent && (
              <div>
                <div className="flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-mute">
                  <span>Recent searches</span>
                  <button
                    type="button"
                    className="hover:text-madder-600"
                    onClick={() => {
                      clearRecentSearches();
                      setOpen(false);
                    }}
                  >
                    Clear
                  </button>
                </div>
                {recent.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => search(r)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-dye-50"
                  >
                    <Clock className="h-4 w-4 text-mute" aria-hidden="true" />
                    {r}
                  </button>
                ))}
              </div>
            )}
            {showSuggestions &&
              suggestions.map((s) => (
                <Link
                  key={s._id}
                  to={`/product/${s.slug}`}
                  onClick={finish}
                  className="block rounded-xl px-3 py-2 text-sm hover:bg-dye-50"
                >
                  {s.name}
                </Link>
              ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
