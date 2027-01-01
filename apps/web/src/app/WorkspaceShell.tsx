import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Building2, Mail, Menu, UserRound, X } from 'lucide-react';
import { SignOutButton } from '@auth/components/SignOutButton.js';
import { OrganizationSwitcher } from '@organizations/components/OrganizationSwitcher.js';
import { BrandMark } from '@shared/ui/BrandMark.js';
import { WorkspaceNavigation } from './WorkspaceNavigation.js';

const accountLinkClass =
  'group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-white/75 no-underline transition duration-150 hover:bg-white/10 hover:text-white hover:no-underline data-[status=active]:bg-white/90 data-[status=active]:text-brand-800 data-[status=active]:shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_16px_32px_-20px_rgb(0_0_0/0.7)] data-[status=active]:backdrop-blur-xl';

const accountIconClass =
  'grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/10 text-white/80 transition group-data-[status=active]:bg-brand-700 group-data-[status=active]:text-white';

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileNavOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };

    const desktopQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(min-width: 1024px)')
        : null;
    const onDesktop = () => {
      if (desktopQuery?.matches) setMobileNavOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    desktopQuery?.addEventListener('change', onDesktop);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      desktopQuery?.removeEventListener('change', onDesktop);
    };
  }, [mobileNavOpen]);

  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="workspace-mobile-bar sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-white/10 bg-[#111111]/90 text-white shadow-[0_18px_36px_-28px_rgb(0_0_0/0.85)] backdrop-blur-xl lg:hidden">
        <Link
          to="/dashboard"
          className="flex min-w-0 items-center gap-2.5 text-white no-underline hover:no-underline"
        >
          <BrandMark size="sm" tone="light" />
          <span className="min-w-0 truncate font-display text-xl font-semibold leading-none tracking-tight text-white">
            StockFlow
          </span>
        </Link>
        <button
          type="button"
          aria-label="Open navigation menu"
          aria-expanded={mobileNavOpen}
          aria-controls="workspace-sidebar"
          onClick={() => setMobileNavOpen(true)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 p-0 text-white shadow-none backdrop-blur-none transition hover:border-white/25 hover:bg-white/10"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
      </header>

      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          tabIndex={-1}
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 cursor-default border-0 bg-black/60 p-0 shadow-none backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        id="workspace-sidebar"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a')) {
            setMobileNavOpen(false);
          }
        }}
        className={[
          'shell-aside workspace-shell-aside fixed inset-y-0 left-0 z-50 flex w-[min(19rem,calc(100vw-3rem))] flex-col overflow-hidden border-r border-white/10 text-white transition-transform duration-300 ease-out lg:visible lg:w-[19rem] lg:translate-x-0',
          mobileNavOpen
            ? 'translate-x-0'
            : 'invisible -translate-x-full lg:visible',
        ].join(' ')}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-20 h-52 w-52 rounded-full bg-brand-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-16 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl"
        />

        <div className="workspace-drawer-header relative z-10 flex items-center justify-between gap-3 px-5 pb-5 lg:block">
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
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileNavOpen(false)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 p-0 text-white shadow-none backdrop-blur-none transition hover:border-white/25 hover:bg-white/10 lg:hidden"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <div className="glass-dark-subtle relative z-10 mx-3 rounded-2xl px-3.5 py-3.5 lg:mx-4">
          <OrganizationSwitcher />
        </div>

        <div className="relative z-10 flex flex-1 flex-col overflow-y-auto px-3 py-4 lg:min-h-0 lg:px-4">
          <WorkspaceNavigation />
        </div>

        <div className="workspace-drawer-footer relative z-10 border-t border-white/10 lg:p-4">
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
        <div id="main-content" tabIndex={-1}>
          {children}
        </div>
      </div>
    </div>
  );
}
