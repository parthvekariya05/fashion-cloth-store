const tones = {
  indigo: 'bg-dye-100 text-dye-800',
  green: 'bg-leaf-100 text-leaf-700',
  amber: 'bg-turmeric-100 text-[#7a5200]',
  red: 'bg-madder-100 text-madder-700',
  gray: 'bg-gray-100 text-gray-700',
};

export default function Badge({ tone = 'indigo', children, className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
