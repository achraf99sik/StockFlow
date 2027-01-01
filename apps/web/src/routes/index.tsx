import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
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
  Warehouse,
} from 'lucide-react';
import {
  gsap,
  prefersReducedMotion,
  refreshScrollTriggersWhenFontsLoad,
  useGSAP,
  useScrollReveal,
} from '@shared/lib/motion.js';
import type { SessionState } from '@auth/model/session.slice.js';
import { getHomeNavigationMode } from '../app/navigation.js';
import { BrandMark } from '@shared/ui/BrandMark.js';
import { Magnetic } from '@shared/ui/Magnetic.js';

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
    description: 'Physical counts, variance review, and controlled approvals.',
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

const marqueeItems = [
  'Live stock visibility',
  'Structured counts',
  'Offline-ready flows',
  'Complete audit trail',
];

// Each half of the marquee repeats the group enough times to always exceed the
// widest viewport, so the -50% loop never exposes a blank gap on the right.
const marqueeCopies = [0, 1, 2, 3];

const stagePoints = [
  'Live balances by product and warehouse',
  'Counts, transfers, and adjustments in one trail',
  'Offline-ready flows that sync when signal returns',
];

function PublicHomePage() {
  const homeNavigationMode = useSelector((state: { session: SessionState }) =>
    getHomeNavigationMode(state.session),
  );
  const pageRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const marqueeTweenRef = useRef<{ timeScale: (value: number) => unknown } | null>(
    null,
  );
  const progressRef = useRef<HTMLDivElement>(null);
  const stepsGridRef = useRef<HTMLDivElement>(null);
  const stepsLineRef = useRef<HTMLDivElement>(null);
  const previewAreaRef = useRef<HTMLDivElement>(null);
  const previewCardRef = useRef<HTMLDivElement>(null);

  useScrollReveal(pageRef);

  useEffect(() => {
    const area = previewAreaRef.current;
    const card = previewCardRef.current;
    if (!area || !card || prefersReducedMotion()) return;
    if (
      typeof window.matchMedia === 'function' &&
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }

    gsap.set(card, {
      transformPerspective: 1200,
      transformOrigin: 'center center',
    });

    const rotateX = gsap.quickTo(card, 'rotateX', {
      duration: 0.6,
      ease: 'power3.out',
    });
    const rotateY = gsap.quickTo(card, 'rotateY', {
      duration: 0.6,
      ease: 'power3.out',
    });

    const handleMove = (event: PointerEvent) => {
      const bounds = area.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      rotateY(x * 9);
      rotateX(-y * 7);
    };

    const handleLeave = () => {
      rotateX(0);
      rotateY(0);
    };

    area.addEventListener('pointermove', handleMove);
    area.addEventListener('pointerleave', handleLeave);

    return () => {
      area.removeEventListener('pointermove', handleMove);
      area.removeEventListener('pointerleave', handleLeave);
      gsap.killTweensOf(card);
    };
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion() || !pageRef.current) return;

      const timeline = gsap.timeline({ defaults: { ease: 'power4.out' } });
      timeline
        .from('[data-landing-nav]', {
          y: -18,
          autoAlpha: 0,
          duration: 0.8,
        })
        .from(
          '[data-hero-eyebrow]',
          { y: 16, autoAlpha: 0, duration: 0.7 },
          '-=0.45',
        )
        .from(
          '[data-hero-line]',
          { yPercent: 118, duration: 1.05, stagger: 0.11 },
          '-=0.45',
        )
        .from(
          '[data-hero-fade]',
          { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.09 },
          '-=0.68',
        )
        .from(
          '[data-hero-stage]',
          { y: 44, autoAlpha: 0, duration: 1.1 },
          '-=0.72',
        )
        .from(
          '[data-hero-card]',
          { y: 20, autoAlpha: 0, duration: 0.85 },
          '-=0.6',
        );

      gsap.from('[data-chart-bar]', {
        scaleY: 0,
        duration: 0.9,
        delay: 1.8,
        stagger: 0.06,
        ease: 'power3.out',
      });

      gsap.utils
        .toArray<HTMLElement>('[data-counter]', pageRef.current)
        .forEach((element) => {
          const target = Number(element.dataset.counter ?? 0);
          if (!Number.isFinite(target)) return;
          const state = { value: 0 };
          element.textContent = '0';
          gsap.to(state, {
            value: target,
            duration: 1.5,
            delay: 1.9,
            ease: 'power2.out',
            onUpdate: () => {
              element.textContent = Math.round(state.value).toLocaleString(
                'en-US',
              );
            },
            onComplete: () => {
              element.textContent = target.toLocaleString('en-US');
            },
          });
        });

      if (marqueeRef.current) {
        marqueeTweenRef.current = gsap.fromTo(
          marqueeRef.current,
          { xPercent: 0 },
          { xPercent: -50, duration: 68, ease: 'none', repeat: -1 },
        );
      }

      if (progressRef.current) {
        gsap.to(progressRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: pageRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.3,
          },
        });
      }

      const parallaxElements = gsap.utils.toArray<HTMLElement>(
        '[data-parallax]',
        pageRef.current,
      );
      parallaxElements.forEach((element) => {
        const distance = Number(element.dataset.parallax ?? 24);
        gsap.to(element, {
          y: -distance,
          ease: 'none',
          scrollTrigger: {
            trigger: element,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      });

      if (stepsGridRef.current && stepsLineRef.current) {
        gsap.to(stepsLineRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: stepsGridRef.current,
            start: 'top 78%',
            end: 'bottom 58%',
            scrub: true,
          },
        });
      }

      refreshScrollTriggersWhenFontsLoad();
    },
    { scope: pageRef },
  );

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen overflow-x-clip"
    >
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left scale-x-0 bg-[linear-gradient(90deg,#111111_0%,#8a8a8a_100%)]"
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header
        data-landing-nav
        className="glass-bar sticky top-0 z-40 border-b border-white/70"
      >
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-10"
        >
          <Link
            to="/"
            className="flex min-w-0 shrink-0 items-center gap-2 text-ink-950 no-underline hover:no-underline sm:gap-3"
          >
            <BrandMark size="sm" />
            <span className="space-y-0.5">
              <span className="font-display block text-lg font-semibold leading-none tracking-tight sm:text-xl">
                StockFlow
              </span>
              <span className="hidden text-[0.625rem] font-bold uppercase tracking-[0.22em] text-brand-700 sm:block">
                Inventory studio
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-semibold text-ink-600 md:flex">
            {[
              ['Features', '#features'],
              ['Modules', '#modules'],
              ['How it works', '#how-it-works'],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="group relative text-ink-600 no-underline transition hover:text-brand-700 hover:no-underline"
              >
                {label}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-0 h-px w-0 bg-brand-500 transition-all duration-300 group-hover:w-full"
                />
              </a>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {homeNavigationMode === 'anonymous' ? (
              <>
                <Link
                  to="/login"
                  className="hidden rounded-full px-2.5 py-2 text-sm font-semibold text-ink-700 no-underline transition hover:bg-brand-50 hover:text-brand-800 hover:no-underline min-[360px]:inline sm:px-3.5"
                >
                  Sign in
                </Link>
                <Magnetic strength={0.12}>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-3.5 py-2 text-sm font-semibold text-white no-underline shadow-[0_14px_28px_-16px_rgb(0_0_0/0.35)] transition hover:bg-brand-800 hover:no-underline sm:px-4"
                  >
                    Get started
                    <ArrowRight
                      aria-hidden="true"
                      className="hidden h-4 w-4 sm:block"
                    />
                  </Link>
                </Magnetic>
              </>
            ) : (
              <Magnetic strength={0.12}>
                <Link
                  to={
                    homeNavigationMode === 'workspace'
                      ? '/dashboard'
                      : '/onboarding'
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-3.5 py-2 text-sm font-semibold text-white no-underline shadow-[0_14px_28px_-16px_rgb(0_0_0/0.35)] transition hover:bg-brand-800 hover:no-underline sm:px-4"
                >
                  {homeNavigationMode === 'workspace'
                    ? 'Open dashboard'
                    : 'Finish setup'}
                  <ArrowRight
                    aria-hidden="true"
                    className="hidden h-4 w-4 sm:block"
                  />
                </Link>
              </Magnetic>
            )}
          </div>
        </nav>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-none flex-col gap-0 px-0 py-0 sm:px-0 lg:px-0 lg:py-0"
      >
        <section className="relative space-y-0 rounded-none border-0 bg-transparent p-0 shadow-none sm:p-0">
          <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 sm:px-6 sm:pb-16 sm:pt-16 lg:px-10 lg:pb-20 lg:pt-20">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-10">
              <div className="lg:col-span-8">
                <span data-hero-eyebrow className="eyebrow">
                  Inventory, composed
                </span>
                <h1 className="mt-5 font-display text-[2.25rem] font-semibold leading-[1.02] tracking-[-0.035em] text-ink-950 sm:mt-6 sm:text-[4.4rem] sm:leading-[0.97] lg:text-[5.5rem] xl:text-[6.1rem]">
                  <span className="block overflow-hidden pb-[0.08em]">
                    <span data-hero-line className="block">
                      Clarity for every
                    </span>
                  </span>
                  <span className="block overflow-hidden pb-[0.08em]">
                    <span data-hero-line className="block">
                      <span className="italic text-brand-700">shelf,</span>{' '}
                      every
                    </span>
                  </span>
                  <span className="block overflow-hidden pb-[0.08em]">
                    <span data-hero-line className="block">
                      movement.
                    </span>
                  </span>
                </h1>
              </div>

              <div className="space-y-6 lg:col-span-4 lg:pb-2">
                <p
                  data-hero-fade
                  className="text-base leading-7 text-ink-600 sm:text-lg"
                >
                  StockFlow brings products, warehouses, movements, counts, and
                  reports into one calm workspace your whole team can trust.
                </p>
                <div
                  data-hero-fade
                  className="flex flex-wrap items-center gap-4"
                >
                  <Magnetic>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white no-underline shadow-[0_18px_36px_-18px_rgb(0_0_0/0.35)] transition hover:bg-brand-800 hover:no-underline"
                    >
                      Create your account
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4"
                      />
                    </Link>
                  </Magnetic>
                  <Link
                    to="/login"
                    className="group inline-flex items-center gap-1.5 rounded-full px-2 py-2 text-sm font-semibold text-ink-800 no-underline transition hover:text-brand-700 hover:no-underline"
                  >
                    Sign in
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>
                <p
                  data-hero-fade
                  className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-ink-400"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                  Free to set up · Ready in minutes
                </p>
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
            <div
              data-hero-stage
              className="hero-surface relative overflow-hidden rounded-[2rem] border border-white/10 px-4 py-10 sm:px-8 sm:py-12 lg:px-12 lg:py-16"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 top-1/2 h-[24rem] w-[24rem] -translate-y-1/2 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-8 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full border border-brand-400/20"
              />

              <div className="relative grid items-center gap-12 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-14">
                <div className="space-y-6">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[0.625rem] font-bold uppercase tracking-[0.18em] text-brand-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                    One quiet source of truth
                  </span>
                  <h2 className="text-3xl font-semibold leading-[1.06] text-white sm:text-4xl lg:text-[2.85rem]">
                    See the whole floor{' '}
                    <span className="italic text-brand-300">at a glance.</span>
                  </h2>
                  <p className="max-w-md text-sm leading-7 text-white/65 sm:text-base">
                    Live balances, careful counts, and a record of every
                    movement — gathered into one calm view your team can act on.
                  </p>
                  <ul className="space-y-3 text-sm text-white/80">
                    {stagePoints.map((point) => (
                      <li key={point} className="flex items-start gap-3">
                        <Check
                          aria-hidden="true"
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-400"
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                  <a
                    href="#modules"
                    className="group inline-flex items-center gap-2 text-sm font-semibold text-brand-200 no-underline transition hover:text-white hover:no-underline"
                  >
                    Explore the modules
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 transition group-hover:translate-x-1"
                    />
                  </a>
                </div>

                <div
                  ref={previewAreaRef}
                  className="relative"
                  style={{ perspective: '1200px' }}
                >
                  <div data-parallax="26">
                    <div
                      ref={previewCardRef}
                      data-hero-card
                      className="relative rounded-[1.7rem] border border-white/15 bg-white/[0.08] p-2 shadow-[0_40px_90px_-42px_rgb(0_0_0/0.85)] backdrop-blur will-change-transform"
                    >
                      <div className="rounded-[1.35rem] bg-[#fafafa] p-5 text-ink-900 sm:p-6">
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
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
                            In sync
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3">
                          {[
                            ['Active products', 1248],
                            ['Open counts', 3],
                            ['Movements today', 86],
                            ['Low stock alerts', 7],
                          ].map(([label, value], index) => (
                            <div
                              key={label}
                              className="rounded-2xl border border-brand-100/80 bg-white p-4"
                            >
                              <p className="text-xs font-semibold text-ink-500">
                                {label}
                              </p>
                              <p
                                data-counter={value}
                                className={`font-display mt-1 text-2xl font-semibold tabular-nums ${
                                  index === 3
                                    ? 'text-brand-500'
                                    : 'text-ink-950'
                                }`}
                              >
                                {Number(value).toLocaleString('en-US')}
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
                            {[38, 54, 44, 70, 58, 86, 64].map(
                              (height, index) => (
                                <span
                                  key={index}
                                  data-chart-bar
                                  style={{ height: `${height}%` }}
                                  className={`flex-1 origin-bottom rounded-t-md ${
                                    index === 5
                                      ? 'bg-brand-500'
                                      : index % 2 === 0
                                        ? 'bg-brand-700/80'
                                        : 'bg-brand-800/50'
                                  }`}
                                />
                              ),
                            )}
                          </div>
                        </div>

                        <div className="mt-4 space-y-2">
                          {[
                            ['Receipt', 'Paper stock · 240 units'],
                            ['Transfer', 'Main → East · 36 units'],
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
                                      : 'bg-brand-700'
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
              </div>
            </div>
          </div>
        </section>

        <div
          className="glass relative mt-12 overflow-hidden border-y border-white/70 py-4 sm:mt-16"
          onMouseEnter={() => marqueeTweenRef.current?.timeScale(0)}
          onMouseLeave={() => marqueeTweenRef.current?.timeScale(1)}
        >
          <div ref={marqueeRef} aria-hidden="true" className="flex w-max">
            {[0, 1].map((half) => (
              <div key={half} className="flex shrink-0">
                {marqueeCopies.map((copy) => (
                  <div
                    key={copy}
                    className="flex shrink-0 items-center gap-10 pr-10"
                  >
                    {marqueeItems.map((item) => (
                      <span
                        key={item}
                        className="flex items-center gap-10 whitespace-nowrap font-display text-lg italic text-ink-800 sm:text-xl"
                      >
                        {item}
                        <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section
          id="features"
          className="relative space-y-0 rounded-none border-0 bg-transparent p-0 py-20 shadow-none sm:p-0 sm:py-28"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <div className="space-y-5 lg:sticky lg:top-28">
                  <span data-reveal className="eyebrow">
                    What you get
                  </span>
                  <h2
                    data-reveal
                    className="text-4xl leading-[1.05] tracking-[-0.025em] sm:text-5xl lg:text-[3.5rem]"
                  >
                    Everything you need to keep stock honest.
                  </h2>
                  <p
                    data-reveal
                    className="max-w-md text-base leading-7 text-ink-600"
                  >
                    Replace scattered spreadsheets and guesswork with a single,
                    dependable view of what you have and where it lives.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="border-t border-brand-100">
                  {features.map(
                    ({ icon: Icon, title, description }, index) => (
                      <article
                        key={title}
                        data-reveal
                        className="group grid gap-5 border-b border-brand-100 py-8 sm:grid-cols-[6rem_1fr] sm:gap-8"
                      >
                        <div className="flex items-center gap-4 sm:flex-col sm:items-start sm:gap-4">
                          <span className="font-display text-2xl font-medium leading-none text-brand-500">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="grid h-10 w-10 place-items-center rounded-full border border-brand-100 bg-white text-brand-700 transition duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white">
                            <Icon aria-hidden="true" className="h-4 w-4" />
                          </span>
                        </div>
                        <div className="space-y-2">
                          <h3 className="font-display text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">
                            {title}
                          </h3>
                          <p className="max-w-xl text-sm leading-7 text-ink-600 sm:text-base">
                            {description}
                          </p>
                        </div>
                      </article>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="modules"
          className="relative space-y-0 overflow-hidden rounded-none border-0 bg-ink-900 p-0 py-20 shadow-none sm:p-0 sm:py-28"
        >
          <div
            aria-hidden="true"
            data-parallax="70"
            className="pointer-events-none absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-brand-700/25 blur-3xl"
          />
          <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
            <header className="grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="space-y-4 lg:col-span-8">
                <span className="eyebrow text-brand-300">
                  Inside the workspace
                </span>
                <h2 className="text-4xl leading-[1.05] tracking-[-0.025em] text-white sm:text-5xl lg:text-[3.5rem]">
                  Focused modules that work together.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-7 text-white/60 lg:col-span-4">
                Each part of StockFlow is shaped around a single job, so your
                team always knows where to go next.
              </p>
            </header>

            <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
              {modules.map(
                ({ icon: Icon, title, description }, index) => (
                  <article
                    key={title}
                    data-reveal
                    onPointerMove={(event) => {
                      const card = event.currentTarget;
                      const bounds = card.getBoundingClientRect();
                      card.style.setProperty(
                        '--spot-x',
                        `${event.clientX - bounds.left}px`,
                      );
                      card.style.setProperty(
                        '--spot-y',
                        `${event.clientY - bounds.top}px`,
                      );
                    }}
                    className="group relative flex flex-col gap-8 overflow-hidden bg-ink-900 p-6 transition duration-300 hover:bg-white/[0.03] sm:p-8"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                      style={{
                        background:
                          'radial-gradient(320px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgb(255 255 255 / 0.14), transparent 68%)',
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-brand-500 transition-transform duration-500 group-hover:scale-x-100"
                    />
                    <div className="flex items-start justify-between gap-3">
                      <span className="glass-pill grid h-11 w-11 place-items-center rounded-full text-brand-300 transition duration-300 group-hover:border-brand-500 group-hover:bg-brand-500 group-hover:text-white">
                        <Icon aria-hidden="true" className="h-5 w-5" />
                      </span>
                      <span className="font-display text-2xl font-medium text-white/20 transition group-hover:text-brand-300/70">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-white">
                        {title}
                      </h3>
                      <p className="mt-2 text-sm leading-7 text-white/60">
                        {description}
                      </p>
                    </div>
                    <span className="mt-auto inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-200">
                      Explore
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </span>
                  </article>
                ),
              )}
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="relative space-y-0 rounded-none border-0 bg-transparent p-0 py-20 shadow-none sm:p-0 sm:py-28"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
            <header className="max-w-3xl space-y-4">
              <span data-reveal className="eyebrow">
                How it works
              </span>
              <h2
                data-reveal
                className="text-4xl leading-[1.05] tracking-[-0.025em] sm:text-5xl lg:text-[3.5rem]"
              >
                From first sign-in to a confident daily rhythm.
              </h2>
            </header>

            <div
              ref={stepsGridRef}
              className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-8"
            >
              <div
                aria-hidden="true"
                className="absolute left-7 right-7 top-7 hidden h-px bg-brand-100 md:block"
              >
                <div
                  ref={stepsLineRef}
                  className="h-full origin-left scale-x-0 bg-[linear-gradient(90deg,#111111_0%,#5c5c5c_60%,#bdbdbd_100%)]"
                />
              </div>
              {steps.map((step) => (
                <article key={step.number} data-reveal className="relative">
                  <span className="glass relative z-10 inline-grid h-14 w-14 place-items-center rounded-full font-display text-lg font-semibold text-brand-700">
                    {step.number}
                  </span>
                  <h3 className="font-display mt-6 text-2xl font-semibold tracking-tight text-ink-950">
                    {step.title}
                  </h3>
                  <p className="mt-3 max-w-sm text-sm leading-7 text-ink-600">
                    {step.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-0 rounded-none border-0 bg-transparent p-0 pb-20 pt-0 shadow-none sm:p-0 sm:pb-28 sm:pt-0">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
            <div
              data-reveal
              className="hero-surface relative overflow-hidden rounded-[2rem] border border-white/10 px-6 py-14 text-center text-white shadow-[0_40px_80px_-44px_rgb(44_44_44/0.85)] sm:px-12 sm:py-20"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl"
              />
              <div className="relative">
                <span className="eyebrow justify-center text-brand-200">
                  Start in minutes
                </span>
                <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-semibold leading-[1.04] tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl">
                  Ready to bring order to your{' '}
                  <span className="italic text-brand-300">inventory?</span>
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-white/70">
                  Create an account, set up your organization, and start
                  tracking stock with confidence.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                  <Magnetic>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-800 no-underline shadow-[0_18px_38px_-20px_rgb(0_0_0/0.8)] transition hover:bg-brand-50 hover:no-underline"
                    >
                      Get started
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 text-brand-500"
                      />
                    </Link>
                  </Magnetic>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white no-underline transition hover:bg-white/10 hover:no-underline"
                  >
                    Sign in
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-ink-900 text-white">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-[linear-gradient(90deg,#111111_0%,#6b6b6b_50%,#bdbdbd_100%)]"
        />
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <BrandMark size="sm" tone="light" />
            <div>
              <p className="font-display text-lg font-semibold leading-none text-white">
                StockFlow
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-white/55">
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
              className="text-white/70 no-underline hover:text-white hover:no-underline"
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
