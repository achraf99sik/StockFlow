import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { RefObject } from 'react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger, useGSAP };

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function refreshScrollTriggersWhenFontsLoad(): void {
  if (
    typeof document !== 'undefined' &&
    'fonts' in document &&
    document.fonts
  ) {
    void document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}

export function useScrollReveal(scope: RefObject<HTMLElement | null>): void {
  useGSAP(
    () => {
      if (prefersReducedMotion() || !scope.current) return;

      const elements = gsap.utils.toArray<HTMLElement>(
        '[data-reveal]',
        scope.current,
      );

      elements.forEach((element) => {
        const delay = Number(element.dataset.revealDelay ?? 0);
        const y = Number(element.dataset.revealY ?? 32);

        gsap.fromTo(
          element,
          { autoAlpha: 0, y },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.95,
            delay,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: element,
              start: 'top 88%',
              once: true,
            },
          },
        );
      });

      refreshScrollTriggersWhenFontsLoad();
    },
    { scope },
  );
}
