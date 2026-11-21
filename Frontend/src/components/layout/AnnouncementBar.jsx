import { Sparkles } from 'lucide-react';

const messages = [
  'Free shipping on orders above ₹1,999',
  '7-day easy returns',
  'Cash on delivery available',
  'Not sure what to wear? Ask the AI stylist',
];

const row = (suffix) =>
  messages.map((message) => (
    <span key={message + suffix} className="mx-8 inline-flex items-center gap-2 whitespace-nowrap">
      <Sparkles className="h-3.5 w-3.5 text-turmeric-400" aria-hidden="true" />
      {message}
    </span>
  ));

export default function AnnouncementBar() {
  return (
    <div role="region" aria-label="Store offers" className="overflow-hidden bg-ink py-2 text-xs text-white sm:text-sm">
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
        <div className="flex shrink-0">{row('a')}</div>
        <div className="flex shrink-0" aria-hidden="true">
          {row('b')}
        </div>
      </div>
    </div>
  );
}
