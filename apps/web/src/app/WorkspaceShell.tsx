import { useRef, type ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { Building2, Mail, UserRound } from 'lucide-react';
import { SignOutButton } from '@auth/index.js';
import { OrganizationSwitcher } from '@organizations/index.js';
import {
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@shared/lib/motion.js';
import { BrandMark } from '@shared/ui/BrandMark.js';
import { WorkspaceNavigation } from './WorkspaceNavigation.js';

const accountLinkClass =
  'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-white/75 no-underline transition duration-150 hover:bg-white/10 hover:text-white hover:no-underline data-[status=active]:bg-white/90 data-[status=active]:text-brand-800 data-[status=active]:shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_16px_32px_-20px_rgb(0_0_0/0.7)] data-[status=active]:backdrop-blur-xl';

const accountIconClass =
  'grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/10 text-white/80 transition group-data-[status=active]:bg-brand-700 group-data-[status=active]:text-white';

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const asideRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion() || !asideRef.current) return;
      gsap.from(asideRef.current, {
        x: -24,
        autoAlpha: 0,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'transform,opacity,visibility',
      });
    },
    { scope: asideRef },
  );

  useGSAP(
    () => {
      if (prefersReducedMotion() || !contentRef.current) return;
      gsap.fromTo(
        contentRef.current,
        { autoAlpha: 0, y: 14 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.55,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        },
      );
    },
    { dependencies: [pathname], scope: contentRef },
  );

  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <aside
        ref={asideRef}
        className="shell-aside relative overflow-hidden border-b border-white/10 text-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[19rem] lg:flex-col lg:border-b-0 lg:border-r lg:border-r-white/10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-20 h-52 w-52 rounded-full bg-brand-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-16 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl"
        />

        <div className="relative z-10 flex items-center justify-between px-5 pb-5 pt-5 lg:block">
          <Link
            to="/dashboard"
            className="flex items-center gap-3 text-white no-underline hover:no-underline"
          >
            <BrandMark tone="light" />
            <span className="space-y-0.5">
              <span className="font-display block text-2xl font-semibold leading-none tracking-tight text-white">
                StockFlow
              </span>
              <span className="block text-[0.625rem] font-bold uppercase tracking-[0.22em] text-white/55">
                Inventory studio
              </span>
            </span>
          </Link>
        </div>

        <div className="glass-dark-subtle relative z-10 mx-3 rounded-2xl px-3.5 py-3.5 lg:mx-4">
          <OrganizationSwitcher />
        </div>

        <div className="relative z-10 flex flex-1 flex-col px-3 py-4 lg:min-h-0 lg:overflow-y-auto lg:px-4">
          <WorkspaceNavigation />
        </div>

        <div className="relative z-10 border-t border-white/10 p-3 lg:p-4">
          <p className="mb-2 hidden px-3 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-white/45 lg:block">
            Account
          </p>
          <nav
            aria-label="Account"
            className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1"
          >
            <Link
              to="/account"
              activeProps={{ 'aria-current': 'page' }}
              className={accountLinkClass}
            >
              <span className={accountIconClass}>
                <UserRound aria-hidden="true" className="h-4 w-4" />
              </span>
              Account settings
            </Link>
            <Link
              to="/invitations/accept"
              activeProps={{ 'aria-current': 'page' }}
              className={accountLinkClass}
            >
              <span className={accountIconClass}>
                <Mail aria-hidden="true" className="h-4 w-4" />
              </span>
              Invitation management
            </Link>
            <Link
              to="/onboarding"
              activeProps={{ 'aria-current': 'page' }}
              className={accountLinkClass}
            >
              <span className={accountIconClass}>
                <Building2 aria-hidden="true" className="h-4 w-4" />
              </span>
              Manage organizations
            </Link>
            <SignOutButton
              variant="sidebar"
              className="justify-start rounded-xl px-3 py-2 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"
            />
          </nav>
        </div>
      </aside>

      <div className="min-w-0 flex-1 lg:pl-[19rem]">
        <div ref={contentRef} id="main-content" tabIndex={-1}>
          {children}
        </div>
      </div>
    </div>
  );
}
