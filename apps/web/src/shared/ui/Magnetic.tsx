import { useEffect, useRef, type ReactNode } from 'react';
import { gsap, prefersReducedMotion } from '@shared/lib/motion.js';

export interface MagneticProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

export function Magnetic({
  children,
  className = '',
  strength = 0.16,
}: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion()) return;
    if (
      typeof window.matchMedia === 'function' &&
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }

    const xTo = gsap.quickTo(element, 'x', {
      duration: 0.5,
      ease: 'power3.out',
    });
    const yTo = gsap.quickTo(element, 'y', {
      duration: 0.5,
      ease: 'power3.out',
    });

    const handlePointerMove = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect();
      xTo((event.clientX - (bounds.left + bounds.width / 2)) * strength);
      yTo((event.clientY - (bounds.top + bounds.height / 2)) * strength);
    };

    const handlePointerLeave = () => {
      xTo(0);
      yTo(0);
    };

    element.addEventListener('pointermove', handlePointerMove);
    element.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      element.removeEventListener('pointermove', handlePointerMove);
      element.removeEventListener('pointerleave', handlePointerLeave);
      gsap.killTweensOf(element);
    };
  }, [strength]);

  return (
    <div
      ref={ref}
      className={['inline-flex will-change-transform', className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}
