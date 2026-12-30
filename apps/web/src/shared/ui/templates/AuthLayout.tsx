import { useRef, type ReactNode } from 'react';
import { ShieldCheck, Sparkles, Warehouse } from 'lucide-react';
import {
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@shared/lib/motion.js';
import { BrandMark } from '../BrandMark.js';

const widthClasses = {
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const;

const promises = [
  {
    icon: Warehouse,
    title: 'Live stock clarity',
    description: 'Balances, movements, and counts in one dependable view.',
  },
  {
    icon: ShieldCheck,
    title: 'Quiet confidence',
    description: 'Role-based access and a complete audit trail by default.',
  },
  {
    icon: Sparkles,
    title: 'Made for the floor',
    description: 'Fast, focused flows that keep working when the signal drops.',
  },
];

export interface AuthLayoutProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: keyof typeof widthClasses;
}

export function AuthLayout({
  title,
  description,
  children,
  footer,
  width = 'md',
}: AuthLayoutProps) {
  const layoutRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion() || !layoutRef.current) return;

      const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
      timeline
        .from('[data-auth-brand]', {
          y: 16,
          autoAlpha: 0,
          duration: 0.75,
        })
        .from(
          '[data-auth-story] > *',
          { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.1 },
          '-=0.45',
        )
        .from(
          '[data-auth-footer]',
          { y: 12, autoAlpha: 0, duration: 0.6 },
          '-=0.5',
        )
        .from(
          '[data-auth-card]',
          { y: 28, autoAlpha: 0, duration: 0.9 },
          '-=0.75',
        )
        .from(
          '[data-auth-card] form',
          { y: 12, autoAlpha: 0, duration: 0.6 },
          '-=0.55',
        );

      gsap.to('[data-auth-orbit]', {
        rotate: 360,
        duration: 75,
        repeat: -1,
        ease: 'none',
      });
    },
    { scope: layoutRef },
  );

  return (
    <main
      ref={layoutRef}
      className="grid min-h-screen w-full max-w-none grid-cols-1 content-stretch gap-0 bg-canvas px-0 py-0 sm:px-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:px-0 lg:py-0"
    >
      <aside className="hero-surface relative hidden overflow-hidden px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-16">
        <div
          aria-hidden="true"
          data-auth-orbit
          className="pointer-events-none absolute -left-28 top-1/3 h-96 w-96 rounded-full border border-dashed border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 top-1/3 h-60 w-60 rounded-full border border-brand-400/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-10 top-10 h-px w-40 bg-gradient-to-r from-brand-500 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-brand-500/15 blur-3xl"
        />

        <div data-auth-brand className="relative flex items-center gap-3">
          <BrandMark size="lg" tone="light" />
          <div>
            <p className="font-display text-3xl font-semibold leading-none tracking-tight text-white">
              StockFlow
            </p>
            <p className="mt-1.5 text-[0.625rem] font-bold uppercase tracking-[0.24em] text-white/55">
              Inventory studio
            </p>
          </div>
        </div>

        <div data-auth-story className="relative max-w-lg space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-brand-200">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            Calm inventory operations
          </span>
          <h2 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white xl:text-5xl">
            Inventory,{' '}
            <span className="italic text-brand-300">composed.</span>
          </h2>
          <p className="max-w-md text-base leading-7 text-white/70">
            One elegant workspace for products, warehouses, movements, counts,
            and reports — so every shelf and every decision stays in step.
          </p>

          <ul className="space-y-4 pt-2">
            {promises.map(
              ({ icon: Icon, title: itemTitle, description: detail }) => (
                <li key={itemTitle} className="flex items-start gap-3.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-brand-200">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span>
                    <strong className="block text-sm font-semibold text-white">
                      {itemTitle}
                    </strong>
                    <span className="mt-0.5 block text-sm leading-6 text-white/60">
                      {detail}
                    </span>
                  </span>
                </li>
              ),
            )}
          </ul>
        </div>

        <p
          data-auth-footer
          className="relative flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/45"
        >
          <span className="h-px w-8 bg-brand-500" />
          Stock clarity from receiving to reporting
        </p>
      </aside>

      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 sm:px-8 lg:px-12 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-brand-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand-700/10 blur-3xl"
        />

        <div className={`relative w-full ${widthClasses[width]} space-y-7`}>
          <div className="flex items-center justify-center gap-3 lg:hidden">
            <BrandMark />
            <span className="font-display text-2xl font-semibold tracking-tight text-ink-950">
              StockFlow
            </span>
          </div>

          <section data-auth-card className="auth-card space-y-6">
            <header className="space-y-2.5">
              <span className="eyebrow">Secure workspace access</span>
              <h1 className="text-[1.85rem] leading-tight sm:text-[2.1rem]">
                {title}
              </h1>
              {description && (
                <p className="text-sm leading-6 text-ink-600">{description}</p>
              )}
            </header>
            {children}
            {footer && (
              <div className="border-t border-brand-100 pt-5 text-sm text-ink-600">
                {footer}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
