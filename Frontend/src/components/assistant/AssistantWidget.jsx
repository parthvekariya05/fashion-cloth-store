import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Send, Sparkles, X } from 'lucide-react';
import { askStylist } from '../../api/assistantApi';
import { getErrorMessage } from '../../api/client';
import useAuth from '../../hooks/useAuth';
import useUi from '../../hooks/useUi';
import { formatPrice } from '../../lib/format';
import ProductImage from '../ui/ProductImage';
import Swatch from '../ui/Swatch';
import { buttonClasses } from '../ui/buttonClasses';

const SUGGESTIONS = [
  'Formal outfit under ₹3000 for men',
  'Red cotton kurti for summer',
  'Party dress for women under ₹2500',
  'Girls frock below ₹1500',
];

function TypingDots() {
  return (
    <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-dye-50 px-4 py-3" role="status" aria-label="The stylist is typing">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2 w-2 rounded-full bg-dye-400"
          animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}

function MiniProduct({ product, onNavigate }) {
  const image = product.images?.[0];
  return (
    <Link
      to={`/product/${product.slug}`}
      onClick={onNavigate}
      className="group block w-36 shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lift"
    >
      <ProductImage src={image?.url} name={product.name} alt={image?.alt || product.name} ratio="aspect-[4/5]" className="transition duration-500 group-hover:scale-105" />
      <div className="p-2.5">
        <p className="line-clamp-2 text-xs font-semibold leading-snug">{product.name}</p>
        <p className="mt-1 text-sm font-bold">{formatPrice(product.salePrice)}</p>
        {product.reason && <p className="mt-1 line-clamp-2 text-[11px] text-mute">{product.reason}</p>}
      </div>
    </Link>
  );
}

export default function AssistantWidget() {
  const { user } = useAuth();
  const { assistantOpen, openAssistant, closeAssistant } = useUi();
  const location = useLocation();
  const owner = user?.id ?? 'guest';

  // messages belong to one user: after logout or login they start fresh
  const [chat, setChat] = useState({ owner, messages: [] });
  const messages = chat.owner === owner ? chat.messages : [];
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const nextId = useRef(0);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending, assistantOpen]);

  useEffect(() => {
    if (!assistantOpen) return undefined;
    inputRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && closeAssistant();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [assistantOpen, closeAssistant, user]);

  const push = (message) =>
    setChat((c) => ({ owner, messages: [...(c.owner === owner ? c.messages : []), { id: ++nextId.current, ...message }] }));

  const send = async (raw) => {
    const message = raw.trim();
    if (!message || sending) return;
    push({ role: 'user', text: message });
    setText('');
    setSending(true);
    try {
      const res = await askStylist(message);
      push({ role: 'assistant', text: res.reply.message, products: res.reply.products, notes: res.reply.notes, searchLink: res.searchLink, fallback: res.fallback });
    } catch (error) {
      push({ role: 'assistant', text: getErrorMessage(error), failed: true });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {!assistantOpen && (
          <motion.button
            key="launcher"
            type="button"
            onClick={openAssistant}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-linear-to-br from-madder-500 to-dye-700 py-3.5 pl-4 pr-5 font-semibold text-white shadow-lift"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">Ask the AI stylist</span>
            <span className="sr-only sm:hidden">Ask the AI stylist</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {assistantOpen && (
          <motion.section
            key="panel"
            role="dialog"
            aria-label="AI stylist"
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 24 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            style={{ transformOrigin: 'bottom right' }}
            className="fixed bottom-4 right-4 z-[55] flex h-[min(80vh,640px)] w-[min(calc(100vw-2rem),400px)] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-line"
          >
            <Swatch bg="bg-dye-800" pattern="pattern-bandhani" className="flex items-start justify-between gap-3 px-5 py-4 text-white">
              <div className="absolute inset-0 bg-linear-to-r from-dye-950/60 to-transparent" aria-hidden="true" />
              <div className="relative">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                  <Sparkles className="h-5 w-5 text-turmeric-300" aria-hidden="true" /> AI stylist
                </h2>
                <p className="text-sm text-dye-100">Tell me what you need. I pick from what is in stock.</p>
              </div>
              <button type="button" aria-label="Close the stylist" onClick={closeAssistant} className="relative grid h-9 w-9 place-items-center rounded-full bg-white/15 transition hover:bg-white/25">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </Swatch>

            {!user ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <p className="font-display text-xl font-bold">Log in to chat with the stylist</p>
                <p className="text-sm text-mute">It is free for customers. Your messages are never stored.</p>
                <Link to="/login" state={{ from: location }} onClick={closeAssistant} className={buttonClasses({ variant: 'primary' })}>
                  Log in
                </Link>
              </div>
            ) : (
              <>
                <div role="log" aria-live="polite" className="flex-1 space-y-4 overflow-y-auto bg-canvas p-4">
                  <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-dye-50 px-4 py-3 text-sm">
                    Hi {user.name.split(' ')[0]}! Tell me the occasion, your budget or a color, and I will pick a few things for you.
                  </div>
                  {messages.length === 0 && (
                    <div className="flex flex-wrap gap-2">
                      {SUGGESTIONS.map((s) => (
                        <button key={s} type="button" onClick={() => send(s)} className="rounded-full bg-white px-3.5 py-2 text-left text-sm font-semibold text-dye-700 ring-1 ring-dye-200 transition hover:bg-dye-50">
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                  {messages.map((m) => (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={m.role === 'user' ? 'flex justify-end' : ''}>
                      {m.role === 'user' ? (
                        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-dye-700 px-4 py-3 text-sm text-white">{m.text}</p>
                      ) : (
                        <div className="space-y-3">
                          <p className={`max-w-[88%] rounded-2xl rounded-bl-md px-4 py-3 text-sm ${m.failed ? 'bg-madder-50 text-madder-700' : 'bg-dye-50'}`}>{m.text}</p>
                          {m.notes?.map((n) => (
                            <p key={n} className="text-xs font-semibold text-mute">
                              {n}
                            </p>
                          ))}
                          {m.products?.length > 0 && (
                            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
                              {m.products.map((p) => (
                                <MiniProduct key={p._id} product={p} onNavigate={closeAssistant} />
                              ))}
                            </div>
                          )}
                          {m.searchLink && (m.fallback || m.products?.length === 0) && (
                            <Link to={m.searchLink} onClick={closeAssistant} className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
                              See more in the shop
                            </Link>
                          )}
                        </div>
                      )}
                    </motion.div>
                  ))}
                  {sending && <TypingDots />}
                  <div ref={endRef} />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(text);
                  }}
                  className="border-t border-line bg-white p-3"
                >
                  <div className="flex items-center gap-2">
                    <label htmlFor="stylist-message" className="sr-only">
                      Your message
                    </label>
                    <input
                      id="stylist-message"
                      ref={inputRef}
                      value={text}
                      maxLength={500}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="For example: black jeans under ₹1500"
                      className="min-w-0 flex-1 rounded-full border border-line bg-dye-50/60 px-4 py-3 text-sm placeholder:text-mute/70 hover:border-dye-300 focus:border-dye-600 focus:bg-white"
                    />
                    <button
                      type="submit"
                      aria-label="Send message"
                      disabled={sending || !text.trim()}
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-dye-700 text-white transition hover:bg-dye-800 active:scale-90 disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {text.length > 400 && <p className="mt-1.5 text-right text-xs text-mute">{text.length}/500</p>}
                </form>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
