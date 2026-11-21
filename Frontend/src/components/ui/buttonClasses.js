const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50';

const variants = {
  primary: 'bg-linear-to-br from-dye-600 to-dye-800 text-white shadow-soft hover:from-dye-500 hover:to-dye-700 hover:shadow-lift',
  accent: 'bg-madder-500 text-white shadow-soft hover:bg-madder-600',
  dark: 'bg-ink text-white hover:bg-dye-800',
  secondary: 'bg-white text-ink ring-1 ring-line hover:bg-dye-50 hover:ring-dye-300',
  ghost: 'text-ink hover:bg-dye-100',
  danger: 'bg-white text-madder-600 ring-1 ring-madder-200 hover:bg-madder-50',
};

const sizes = {
  sm: 'px-3.5 py-2 text-sm',
  md: 'px-5 py-3 text-sm',
  lg: 'px-7 py-3.5 text-base',
  icon: 'h-10 w-10 text-sm',
};

// For links that should look like buttons: <Link className={buttonClasses({ variant: 'primary' })}>
export const buttonClasses = ({ variant = 'primary', size = 'md', className = '' } = {}) =>
  `${base} ${variants[variant]} ${sizes[size]} ${className}`;
