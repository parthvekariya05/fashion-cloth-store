import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import usePageTitle from '../hooks/usePageTitle';
import Accordion from '../components/ui/Accordion';

const policies = [
  { title: 'Shipping', text: 'A flat fee of ₹99 applies to each order. Orders above ₹1,999 ship free. Most orders arrive in about 5 days.' },
  { title: 'Returns', text: 'You can return an item within 7 days of delivery. Items must be unused and in their original condition.' },
  { title: 'Payments', text: 'Pay by cash on delivery, UPI, card or net banking. Online payments in this store are a practice mode and no real money is taken.' },
];

const faqs = [
  { title: 'How do I track my order?', content: 'Open My orders from your account menu. Each order shows its progress from placed to delivered, and a tracking reference once it has shipped.' },
  { title: 'Can I cancel an order?', content: 'Yes, until it ships. Open the order and choose Cancel this order. The items go back to the store straight away.' },
  { title: 'Why can I not pick a size?', content: 'A size that is crossed out is sold out in the color you chose. Try another color or size.' },
  { title: 'I forgot my password', content: 'Use the Forgot password link on the login page. We email you a link that works for 15 minutes.' },
  { title: 'Is my payment safe?', content: 'This is a demo store. Online payment screens are practice screens, and your card or bank details are never asked for.' },
];

export default function Help() {
  usePageTitle('Help and returns');
  const { hash } = useLocation();

  // jump to a section when the link has #faq
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView?.({ behavior: 'smooth' });
  }, [hash]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-4xl font-bold tracking-tight">Help and returns</h1>
      <p className="mt-2 text-mute">Simple rules for shipping, returns and payments.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {policies.map((p) => (
          <section key={p.title} className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-line">
            <h2 className="font-display text-lg font-bold">{p.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-mute">{p.text}</p>
          </section>
        ))}
      </div>

      <section id="faq" className="mt-14 scroll-mt-28">
        <h2 className="mb-4 font-display text-2xl font-bold">Questions and answers</h2>
        <Accordion items={faqs} />
      </section>
    </div>
  );
}
