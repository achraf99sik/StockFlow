export type BrandMarkSize = 'sm' | 'md' | 'lg';

const sizeClasses: Record<BrandMarkSize, string> = {
  sm: 'h-9 w-9 rounded-xl text-base',
  md: 'h-11 w-11 rounded-2xl text-xl',
  lg: 'h-14 w-14 rounded-2xl text-2xl',
};

export interface BrandMarkProps {
  size?: BrandMarkSize;
  className?: string;
}

export function BrandMark({ size = 'md', className = '' }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={[
        'relative grid shrink-0 place-items-center overflow-hidden bg-[linear-gradient(140deg,#F7374F_0%,#88304E_48%,#522546_100%)] font-display font-bold leading-none text-white shadow-[0_16px_32px_-18px_rgb(82_37_70/0.95)] ring-1 ring-inset ring-white/25',
        sizeClasses[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent"
      />
      <span className="relative -translate-y-px">S</span>
    </span>
  );
}
