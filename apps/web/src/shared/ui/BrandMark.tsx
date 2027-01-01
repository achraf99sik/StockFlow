export type BrandMarkSize = 'sm' | 'md' | 'lg';
export type BrandMarkTone = 'dark' | 'light';

const sizeClasses: Record<BrandMarkSize, string> = {
  sm: 'h-10 w-10',
  md: 'h-12 w-12',
  lg: 'h-16 w-16',
};

export interface BrandMarkProps {
  size?: BrandMarkSize;
  /** `dark` renders the logo in black for light surfaces; `light` renders it in white for dark surfaces. */
  tone?: BrandMarkTone;
  className?: string;
}

export function BrandMark({
  size = 'md',
  tone = 'dark',
  className = '',
}: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={[
        'inline-grid shrink-0 place-items-center',
        sizeClasses[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <img
        src="/logo.svg"
        alt=""
        draggable={false}
        className={[
          'h-full w-full select-none object-contain',
          tone === 'light' ? 'invert' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      />
    </span>
  );
}
