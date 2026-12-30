import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Check,
  ClipboardCheck,
  CloudOff,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Warehouse,
} from 'lucide-react';
import { BrandMark } from '@shared/ui/BrandMark.js';

export const Route = createFileRoute('/')({
  component: PublicHomePage,
});

const features = [
  {
    icon: Warehouse,
    title: 'Live stock visibility',
    description:
      'See balances by product and warehouse the moment goods are received, issued, or transferred.',
  },
  {
    icon: ClipboardCheck,
    title: 'Counts without chaos',
    description:
      'Run structured inventory counts, review differences, and approve adjustments with a clear audit trail.',
  },
  {
    icon: CloudOff,
    title: 'Built for the floor',
    description:
      'Queue movements while offline and let StockFlow synchronize cleanly when the connection returns.',
  },
];

const modules = [
  {
    icon: Boxes,
    title: 'Catalog',
    description:
      'Products, categories, barcodes, and warehouses in one organized place.',
  },
  {
    icon: RefreshCw,
    title: 'Stock',
    description:
      'Receipts, issues, transfers, adjustments, and movement history.',
  },
  {
    icon: ClipboardCheck,
    title: 'Counts',
    description:
      'Physical counts, variance review, and controlled approvals.',
  },
  {
    icon: BarChart3,
    title: 'Reports',
    description: 'Dashboards, inventory reports, and audit-ready exports.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Set up your workspace',
    description:
      'Create an organization, invite your team, and define the roles that match how you work.',
  },
  {
    number: '02',
    title: 'Bring inventory in',
    description:
      'Add products and warehouses, then record receipts as stock arrives at each location.',
  },
  {
    number: '03',
    title: 'Run the day with confidence',
    description:
      'Move stock, count shelves, and check reports knowing every change is recorded.',
  },
];

const capabilities = [
  'Multi-warehouse clarity',
  'Role-based access',
  'Offline-ready flows',
  'Complete audit trail',
];

function PublicHomePage() {
  return (
    <div className="min-h-screen overflow-hidden bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-brand-100/70 bg-canvas/85 backdrop-blur-xl">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-10"
        >
          <Link
            to="/"
            className="flex items-center gap-3 text-ink-950 no-underline hover:no-underline"
          >
            <BrandMark size="sm" />
            <span className="space-y-0.5">
              <span className="font-display block text-xl font-semibold leading-none tracking-tight">
                StockFlow
              </span>
              <span className="block text-[0.625rem] font-bold uppercase tracking-[0.22em] text-brand-700">
                Inventory studio
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-semibold text-ink-600 md:flex">
            <a
              href="#features"
              className="text-ink-600 no-underline hover:text-brand-700 hover:no-underline"
            >
              Features
            </a>
            <a
              href="#modules"
              className="text-ink-600 no-underline hover:text-brand-700 hover:no-underline"
            >
              Modules
            </a>
            <a
              href="#how-it-works"
              className="text-ink-600 no-underline hover:text-brand-700 hover:no-underline"
            >
              How it works
            </a>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-700 no-underline transition hover:bg-brand-50 hover:text-brand-800 hover:no-underline"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-sm font-semibold text-white no-underline shadow-[0_14px_28px_-16px_rgb(136_48_78/0.9)] transition hover:bg-brand-800 hover:no-underline"
            >
              Get started
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-none flex-col gap-0 px-0 py-0 sm:px-0 lg:px-0 lg:py-0"
      >
        <section className="hero-surface relative space-y-0 overflow-hidden rounded-none border-0 p-0 shadow-none sm:p-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-28 top-1/2 h-[26rem] w-[26rem] -translate-y-1/2 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-12 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full border border-brand-400/20"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:px-10 lg:py-24">
            <div className="space-y-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brand-200">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                Inventory operations, simplified
              </span>
              <div className="space-y-5">
                <h1 className="max-w-2xl text-[2.65rem] font-semibold leading-[1.03] tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
                  Stock clarity from receiving to{' '}
                  <span className="italic text-brand-300">reporting.</span>
                </h1>
                <p className="max-w-xl text-base leading-7 text-rose-50/70 sm:text-lg">
                  StockFlow brings products, warehouses, movements, counts, and
                  reports into one calm workspace your whole team can trust.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-800 no-underline shadow-[0_20px_42px_-22px_rgb(0_0_0/0.85)] transition hover:bg-brand-50 hover:no-underline"
                >
                  Create your account
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 text-brand-500"
                  />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-rose-50 no-underline transition hover:bg-white/10 hover:no-underline"
                >
                  Sign in to your workspace
                </Link>
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-rose-50/65">
                {capabilities.map((capability) => (
                  <li key={capability} className="flex items-center gap-2">
                    <Check
                      aria-hidden="true"
                      className="h-4 w-4 text-brand-400"
                    />
                    {capability}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-2xl bg-brand-500/20 blur-2xl"
              />
              <div className="relative rounded-[1.85rem] border border-white/15 bg-white/[0.07] p-2 shadow-[0_40px_90px_-42px_rgb(0_0_0/0.85)] backdrop-blur">
                <div className="rounded-[1.45rem] bg-[#fff8f7] p-5 text-ink-900 sm:p-6">
                  <div className="flex items-start justify-between gap-3 border-b border-brand-100 pb-4">
                    <div>
                      <p className="text-[0.625rem] font-bold uppercase tracking-[0.18em] text-brand-700">
                        Today&apos;s overview
                      </p>
                      <p className="font-display mt-1 text-xl font-semibold text-ink-950">
                        Main warehouse
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                      In sync
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {[
                      ['Active products', '1,248'],
                      ['Open counts', '3'],
                      ['Movements today', '86'],
                      ['Low stock alerts', '7'],
                    ].map(([label, value], index) => (
                      <div
                        key={label}
                        className="rounded-2xl border border-brand-100/80 bg-white p-4 shadow-[0_1px_2px_rgb(44_44_44/0.03)]"
                      >
                        <p className="text-xs font-semibold text-ink-500">
                          {label}
                        </p>
                        <p
                          className={`font-display mt-1 text-2xl font-semibold ${
                            index === 3 ? 'text-brand-500' : 'text-ink-950'
                          }`}
                        >
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 rounded-2xl border border-brand-100/80 bg-white p-4">
                    <div className="flex items-end justify-between gap-2">
                      <p className="text-xs font-semibold text-ink-500">
                        Stock movement this week
                      </p>
                      <span className="text-[0.625rem] font-bold uppercase tracking-[0.14em] text-brand-700">
                        +18%
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="mt-3 flex h-16 items-end gap-1.5"
                    >
                      {[38, 54, 44, 70, 58, 86, 64].map((height, index) => (
                        <span
                          key={index}
                          style={{ height: `${height}%` }}
                          className={`flex-1 rounded-t-md ${
                            index === 5
                              ? 'bg-brand-500'
                              : index % 2 === 0
                                ? 'bg-brand-700/80'
                                : 'bg-brand-800/50'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {[
                      ['Receipt', 'Paper stock · 240 units'],
                      ['Transfer', 'Main → East · 36 units'],
                      ['Adjustment', 'Cycle count · 2 items'],
                    ].map(([type, detail], index) => (
                      <div
                        key={type}
                        className="flex items-center justify-between gap-3 rounded-xl border border-brand-100/70 bg-white px-3.5 py-2.5 text-sm"
                      >
                        <span className="flex items-center gap-2.5 font-semibold text-ink-900">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              index === 0
                                ? 'bg-brand-500'
                                : index === 1
                                  ? 'bg-brand-700'
                                  : 'bg-brand-800'
                            }`}
                          />
                          {type}
                        </span>
                        <span className="text-right text-xs text-ink-500">
                          {detail}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-0 rounded-none border-0 border-b border-brand-100/70 bg-white p-0 shadow-none sm:p-0">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-10">
            {capabilities.map((capability, index) => (
              <div
                key={capability}
                className="flex items-center gap-3 rounded-xl border border-brand-100/70 bg-canvas/60 px-4 py-3"
              >
                <span className="font-display text-lg font-semibold text-brand-500">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="text-sm font-semibold text-ink-800">
                  {capability}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section
          id="features"
          className="relative space-y-12 overflow-hidden rounded-none border-0 bg-transparent p-0 py-16 shadow-none sm:p-0 sm:py-24"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 top-10 h-96 w-96 rounded-full bg-brand-500/10 blur-3xl"
          />
          <div className="relative mx-auto w-full max-w-7xl space-y-12 px-4 sm:px-6 lg:px-10">
            <header className="max-w-2xl space-y-4">
              <span className="eyebrow">What you get</span>
              <h2 className="text-3xl leading-tight sm:text-5xl">
                Everything you need to keep stock honest.
              </h2>
              <p className="text-base leading-7">
                Replace scattered spreadsheets and guesswork with a single,
                dependable view of what you have and where it lives.
              </p>
            </header>

            <div className="grid gap-5 md:grid-cols-3">
              {features.map(({ icon: Icon, title, description }, index) => {
                const featured = index === 1;
                return (
                  <article
                    key={title}
                    className={
                      featured
                        ? 'hero-surface relative overflow-hidden rounded-3xl border border-white/10 p-7 text-rose-50 shadow-[0_30px_60px_-38px_rgb(44_44_44/0.8)]'
                        : 'relative overflow-hidden rounded-3xl border border-brand-100/80 bg-white p-7 shadow-card transition duration-200 hover:-translate-y-1 hover:border-brand-300'
                    }
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,#F7374F_0%,#88304E_60%,#522546_100%)] ${
                        featured ? 'opacity-100' : 'opacity-70'
                      }`}
                    />
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={
                          featured
                            ? 'grid h-11 w-11 place-items-center rounded-2xl border border-white/15 bg-white/10 text-brand-200'
                            : 'grid h-11 w-11 place-items-center rounded-2xl bg-[linear-gradient(140deg,#88304E_0%,#522546_100%)] text-white shadow-[0_14px_28px_-16px_rgb(82_37_70/0.85)]'
                        }
                      >
                        <Icon aria-hidden="true" className="h-5 w-5" />
                      </span>
                      <span
                        className={`font-display text-3xl font-medium ${
                          featured ? 'text-white/20' : 'text-brand-200'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h3
                      className={`font-display mt-6 text-2xl font-semibold ${
                        featured ? 'text-white' : 'text-ink-950'
                      }`}
                    >
                      {title}
                    </h3>
                    <p
                      className={`mt-2.5 text-sm leading-6 ${
                        featured ? 'text-rose-50/70' : 'text-ink-600'
                      }`}
                    >
                      {description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="modules"
          className="relative space-y-0 overflow-hidden rounded-none border-0 bg-ink-900 p-0 py-16 shadow-none sm:p-0 sm:py-24"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-0 h-96 w-96 rounded-full bg-brand-700/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-brand-500/15 blur-3xl"
          />
          <div className="relative mx-auto w-full max-w-7xl space-y-12 px-4 sm:px-6 lg:px-10">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl space-y-4">
                <span className="eyebrow text-brand-300 before:bg-brand-500">
                  Inside the workspace
                </span>
                <h2 className="text-3xl leading-tight text-white sm:text-5xl">
                  Focused modules that work together.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-rose-50/60">
                Each part of StockFlow is shaped around a single job, so your
                team always knows where to go next.
              </p>
            </header>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {modules.map(({ icon: Icon, title, description }, index) => (
                <article
                  key={title}
                  className="group relative flex flex-col gap-5 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] p-6 transition duration-200 hover:-translate-y-1 hover:border-brand-500/50 hover:bg-white/[0.08]"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[linear-gradient(140deg,#F7374F_0%,#88304E_100%)] text-white shadow-[0_14px_28px_-16px_rgb(247_55_79/0.8)]">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="font-display text-3xl font-medium text-white/15 transition group-hover:text-brand-300/60">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </span>
                  <span>
                    <strong className="font-display block text-xl font-semibold text-white">
                      {title}
                    </strong>
                    <span className="mt-1.5 block text-sm leading-6 text-rose-50/60">
                      {description}
                    </span>
                  </span>
                  <span className="mt-auto h-px w-full bg-gradient-to-r from-brand-500/60 to-transparent" />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="relative space-y-12 rounded-none border-0 bg-transparent p-0 py-16 shadow-none sm:p-0 sm:py-24"
        >
          <div className="mx-auto w-full max-w-7xl space-y-12 px-4 sm:px-6 lg:px-10">
            <header className="max-w-2xl space-y-4">
              <span className="eyebrow">How it works</span>
              <h2 className="text-3xl leading-tight sm:text-5xl">
                From first sign-in to a confident daily rhythm.
              </h2>
            </header>

            <div className="grid gap-5 md:grid-cols-3">
              {steps.map((step) => (
                <article
                  key={step.number}
                  className="group relative overflow-hidden rounded-3xl border border-brand-100/80 bg-white p-7 shadow-card transition duration-200 hover:-translate-y-1 hover:border-brand-300"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-5xl font-semibold leading-none text-brand-500">
                      {step.number}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-px flex-1 bg-gradient-to-r from-brand-200 to-transparent"
                    />
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-4 w-4 text-brand-700 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </div>
                  <h3 className="font-display mt-6 text-xl font-semibold text-ink-950">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-6 text-ink-600">
                    {step.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-0 rounded-none border-0 bg-transparent p-0 pb-16 pt-0 shadow-none sm:p-0 sm:pb-20 sm:pt-0">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="hero-surface relative overflow-hidden rounded-[2rem] border border-white/10 p-8 text-rose-50 shadow-[0_40px_80px_-44px_rgb(44_44_44/0.85)] sm:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 right-20 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl"
              />
              <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.625rem] font-bold uppercase tracking-[0.18em] text-brand-200">
                    <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                    Start in minutes
                  </span>
                  <h2 className="text-3xl leading-tight text-white sm:text-4xl">
                    Ready to bring order to your inventory?
                  </h2>
                  <p className="text-base leading-7 text-rose-50/70">
                    Create an account, set up your organization, and start
                    tracking stock with confidence.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-800 no-underline shadow-[0_18px_38px_-20px_rgb(0_0_0/0.8)] transition hover:bg-brand-50 hover:no-underline"
                  >
                    Get started
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 text-brand-500"
                    />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-rose-50 no-underline transition hover:bg-white/10 hover:no-underline"
                  >
                    Sign in
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-ink-900 text-rose-50">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-[linear-gradient(90deg,#F7374F_0%,#88304E_50%,#522546_100%)]"
        />
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <BrandMark size="sm" />
            <div>
              <p className="font-display text-lg font-semibold leading-none text-white">
                StockFlow
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-50/55">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-brand-400"
                />
                Reliable inventory operations
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5 text-sm font-semibold">
            <Link
              to="/login"
              className="text-rose-50/70 no-underline hover:text-white hover:no-underline"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="text-brand-300 no-underline hover:text-white hover:no-underline"
            >
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
