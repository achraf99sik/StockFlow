import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'ghost'
  | 'sidebar';
export type ButtonSize = 'sm' | 'md';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-brand-700 text-white shadow-[0_14px_30px_-16px_rgb(136_48_78/0.85)] hover:bg-brand-800 active:bg-brand-900',
  secondary:
    'border-brand-100 bg-white text-ink-800 shadow-[0_1px_2px_rgb(44_44_44/0.05)] hover:border-brand-200 hover:bg-brand-50/60',
  danger:
    'border-brand-200 bg-white text-brand-800 shadow-[0_1px_2px_rgb(44_44_44/0.05)] hover:border-brand-300 hover:bg-brand-50',
  ghost:
    'border-transparent bg-transparent text-ink-600 shadow-none hover:bg-ink-100 hover:text-ink-900',
  sidebar:
    'border-white/10 bg-white/5 text-rose-50 shadow-none hover:border-white/20 hover:bg-white/10 hover:text-white',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'rounded-lg px-2.5 py-1.5 text-xs',
  md: 'rounded-xl px-3.5 py-2.5 text-sm',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex cursor-pointer items-center justify-center gap-2 border font-semibold tracking-[-0.01em] transition duration-150 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-60',
        variantClasses[variant],
        sizeClasses[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}
