import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectControlProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

/**
 * Native select with a custom-drawn control surface and option menu. Keeping
 * the underlying `<select>` preserves full keyboard, screen-reader, and
 * platform picker behaviour while giving every form a consistent look.
 */
export function SelectControl({
  className = '',
  wrapperClassName = '',
  children,
  ...props
}: SelectControlProps) {
  return (
    <div className={`relative ${wrapperClassName}`.trim()}>
      <select
        {...props}
        className={`appearance-none pr-10 ${className}`.trim()}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
      />
    </div>
  );
}
