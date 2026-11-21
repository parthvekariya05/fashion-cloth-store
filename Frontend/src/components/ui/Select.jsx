import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { fieldClasses } from './fieldClasses';

// Styled native select (works on phones and with keyboards): <Select label="State" {...register('state')}><option>..</option></Select>
const Select = forwardRef(function Select({ label, error, className = '', children, hideLabel = false, ...props }, ref) {
  const id = useId();

  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-semibold text-ink'}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          ref={ref}
          aria-invalid={error ? 'true' : 'false'}
          className={`${fieldClasses(error)} appearance-none pr-10`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-madder-600">
          {error}
        </p>
      )}
    </div>
  );
});

export default Select;
