import { useRef } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import {
  selectActiveMembership,
  type SessionState,
} from '@auth/index.js';
import {
  gsap,
  prefersReducedMotion,
  useGSAP,
  useScrollReveal,
} from '@shared/lib/motion.js';
import { visibleWorkspaceNavigation } from '../../app/navigation.js';
import { WorkspaceIcon } from '../../app/WorkspaceIcon.js';

export const Route = createFileRoute('/__app/home')({
  component: HomePage,
});

const highlights = [
  {
    icon: Layers,
    title: 'One source of truth',
    description:
      'Products, warehouses, and stock balances stay aligned across every device.',
  },
  {
    icon: ShieldCheck,
    title: 'Confident operations',
    description:
      'Counts, transfers, and adjustments are recorded with a complete audit trail.',
  },
  {
    icon: Sparkles,
    title: 'Ready when you are',
    description:
      'Queue movements offline and synchronize cleanly when connectivity returns.',
  },
];

function HomePage() {
  const mainRef = useRef<HTMLElement>(null);
  const membership = useSelector((state: { session: SessionState }) =>
    selectActiveMembership(state),
  );
  const items = visibleWorkspaceNavigation(membership?.permissions);
  const primaryModule = items.find((item) => item.to === '/stock') ?? items[0];
  const roleLabel = membership?.roles.length
    ? membership.roles.join(', ')
    : 'Workspace member';

  useScrollReveal(mainRef);

  useGSAP(
    () => {
      if (prefersReducedMotion() || !mainRef.current) return;

      const timeline = gsap.timeline({ defaults: { ease: 'power4.out' } });
      timeline
        .from('[data-home-fade]', {
          y: 18,
          autoAlpha: 0,
          duration: 0.7,
          stagger: 0.08,
        })
        .from(
          '[data-home-line]',
          { yPercent: 115, duration: 1, stagger: 0.1 },
          '-=0.45',
        )
        .from(
          '[data-home-stat]',
          { y: 14, autoAlpha: 0, duration: 0.55, stagger: 0.07 },
          '-=0.6',
        );
    },
    { scope: mainRef },
  );

  return (
    <main ref={mainRef} className="gap-8">
      <section className="hero-surface relative space-y-0 overflow-hidden border-transparent p-6 text-white shadow-[0_36px_80px_-46px_rgb(44_44_44/0.85)] sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-12 h-44 w-44 rounded-full border border-brand-400/25"
        />
        <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:items-end">
          <div className="space-y-5">
            <span
              data-home-fade
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-brand-200"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              Workspace home
            </span>
            <div className="space-y-3">
              <h1 className="max-w-2xl text-4xl font-semibold leading-[1.06] text-white sm:text-5xl">
                <span className="block overflow-hidden pb-[0.08em]">
                  <span data-home-line className="block">
                    Inventory, composed
                  </span>
                </span>{' '}
                <span className="block overflow-hidden pb-[0.08em]">
                  <span data-home-line className="block">
                    with{' '}
                    <span className="italic text-brand-300">clarity.</span>
                  </span>
                </span>
              </h1>
              <p
                data-home-fade
                className="max-w-xl text-base leading-7 text-white/70"
              >
                Welcome back. Your catalog, stock movements, counts, and reports
                are gathered in one calm workspace, ready for the day ahead.
              </p>
            </div>
            <div data-home-fade className="flex flex-wrap items-center gap-3">
              {primaryModule && (
                <Link
                  to={primaryModule.to}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 no-underline shadow-[0_18px_36px_-20px_rgb(0_0_0/0.8)] transition hover:bg-brand-50 hover:no-underline"
                >
                  Open {primaryModule.label}
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 text-brand-500"
                  />
                </Link>
              )}
              {items.some((item) => item.to === '/reports') && (
                <Link
                  to="/reports"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white no-underline transition hover:bg-white/10 hover:no-underline"
                >
                  View reports
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
            <div
              data-home-stat
              className="flex items-center justify-between gap-4 border-b border-white/10 pb-3"
            >
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-white/55">
                Active role
              </dt>
              <dd className="text-sm font-semibold text-white">{roleLabel}</dd>
            </div>
            <div
              data-home-stat
              className="flex items-center justify-between gap-4 border-b border-white/10 pb-3"
            >
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-white/55">
                Access
              </dt>
              <dd className="text-sm font-semibold text-white">
                {membership?.permissions.length ?? 0} permissions
              </dd>
            </div>
            <div
              data-home-stat
              className="flex items-center justify-between gap-4"
            >
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-white/55">
                Modules available
              </dt>
              <dd className="text-sm font-semibold text-white">
                {items.length}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="border-transparent bg-transparent p-0 shadow-none">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <span className="eyebrow">Your workspace</span>
            <h2 className="text-2xl">Move through your day</h2>
          </div>
          <p className="max-w-md text-sm">
            Each module is shaped around a single job, so the next step is always
            easy to find.
          </p>
        </header>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-brand-200 bg-white/70 px-6 py-10 text-center">
            <p className="font-medium text-ink-700">
              Your membership does not grant access to any workspace modules.
            </p>
            <p className="mt-1 text-sm">
              Ask an organization administrator to review your role permissions.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item, index) => (
              <li
                key={item.to}
                data-reveal
                data-reveal-delay={String(index * 0.05)}
              >
                <Link
                  to={item.to}
                  className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-2xl border border-brand-100/80 bg-white p-5 text-ink-900 no-underline shadow-[0_1px_2px_rgb(44_44_44/0.04)] transition duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_24px_46px_-28px_rgb(0_0_0/0.3)] hover:no-underline"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-[linear-gradient(90deg,#111111_0%,#5c5c5c_60%,#bdbdbd_100%)] transition-transform duration-500 group-hover:scale-x-100"
                  />
                  <span className="flex items-start justify-between gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-full border border-brand-100 bg-brand-50 text-brand-700 transition duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white">
                      <WorkspaceIcon route={item.to} className="h-5 w-5" />
                    </span>
                    <span className="font-display text-2xl font-medium text-brand-200 transition group-hover:text-brand-500">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </span>
                  <span className="space-y-1.5">
                    <strong className="font-display block text-xl font-semibold text-ink-950">
                      {item.label}
                    </strong>
                    <span className="block text-sm leading-6 text-ink-600">
                      {item.description}
                    </span>
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                    Open module
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 text-brand-500 transition group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-transparent bg-transparent p-0 shadow-none">
        <div className="grid gap-4 md:grid-cols-3">
          {highlights.map(
            ({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                data-reveal
                data-reveal-delay={String(index * 0.06)}
                className="relative overflow-hidden rounded-2xl border border-brand-100/70 bg-white/85 p-5 shadow-[0_1px_2px_rgb(44_44_44/0.03)] backdrop-blur"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-5 left-0 w-0.5 rounded-full bg-brand-500"
                />
                <span className="mb-4 grid h-9 w-9 place-items-center rounded-xl bg-ink-900 text-white">
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </span>
                <h3 className="font-display text-lg font-semibold text-ink-950">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-6">{description}</p>
                <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                  <Check
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-brand-500"
                  />
                  Built into StockFlow
                </p>
              </article>
            ),
          )}
        </div>
      </section>
    </main>
  );
}
