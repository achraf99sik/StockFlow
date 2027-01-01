import { useMemo, useRef } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Clock,
  Package,
  TriangleAlert,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { selectActiveMembership, selectActiveOrgId, type SessionState } from '@auth/model/session.slice.js';
import { useHasPermission } from '@auth/model/usePermission.js';
import {
  MOVEMENT_TYPE_OPTIONS,
  movementTypeLabel,
} from '@inventory/model/inventory.forms.js';
import { lowStockQueryOptions } from '@inventory/api/inventory.queries.js';
import { organizationsQueryOptions } from '@organizations/api/organizations.queries.js';
import {
  gsap,
  prefersReducedMotion,
  useGSAP,
  useScrollReveal,
} from '@shared/lib/motion.js';
import { formatApiError } from '@shared/api/errors.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { visibleWorkspaceNavigation } from '../../../app/navigation.js';
import { WorkspaceIcon } from '../../../app/WorkspaceIcon.js';
import {
  dashboardQueryOptions,
  type DashboardSummary,
} from '../api/reporting.queries.js';
import { formatReportDateTime } from '../model/reporting.forms.js';

type RecentMovement = DashboardSummary['recentMovements'][number];
type StockDistribution = DashboardSummary['stockDistribution'][number];

const DISTRIBUTION_SHADES = [
  '#171717',
  '#3f3f3f',
  '#666666',
  '#8f8f8f',
  '#b8b8b8',
  '#dedede',
] as const;

const DONUT_RADIUS = 54;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

function numericValue(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatQuantity(value: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatCurrency(value: string, currency: string | undefined): string {
  const numeric = numericValue(value);
  if (currency) {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(numeric);
    } catch {
      // Fall back to a plain number when the currency code is not supported.
    }
  }
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
}

function movementTone(type: RecentMovement['type']): BadgeTone {
  switch (type) {
    case 'RECEIPT':
      return 'success';
    case 'ISSUE':
      return 'warning';
    case 'TRANSFER':
      return 'info';
    default:
      return 'neutral';
  }
}

type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  iconClassName = 'bg-ink-900 text-white',
  counter,
  decimals = 0,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  iconClassName?: string;
  counter?: number;
  decimals?: number;
}) {
  return (
    <article
      data-home-stat
      className="glass relative overflow-hidden rounded-2xl p-4 sm:p-5"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-white/60 blur-2xl"
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[0.625rem] font-bold uppercase tracking-[0.1em] text-ink-500">
          {label}
        </p>
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${iconClassName}`}
        >
          <Icon aria-hidden="true" className="h-4 w-4" />
        </span>
      </div>
      <p
        className="font-display relative mt-3 text-[1.35rem] font-semibold leading-tight tracking-tight tabular-nums text-ink-950 sm:text-[1.75rem] sm:leading-none"
        data-counter={counter}
        data-counter-decimals={counter !== undefined ? decimals : undefined}
      >
        {value}
      </p>
      <p className="relative mt-2 text-xs leading-5 text-ink-600">{hint}</p>
    </article>
  );
}

function StockDistributionChart({
  distribution,
}: {
  distribution: readonly StockDistribution[];
}) {
  const total = distribution.reduce(
    (sum, entry) => sum + numericValue(entry.quantity),
    0,
  );
  const segments = distribution.map((entry, index) => {
    const quantity = numericValue(entry.quantity);
    const share = total > 0 ? quantity / total : 0;
    return {
      entry,
      quantity,
      share,
      shade: DISTRIBUTION_SHADES[index % DISTRIBUTION_SHADES.length],
    };
  });
  const arcs = segments.map((segment, index) => {
    const length = segment.share * DONUT_CIRCUMFERENCE;
    const offset = segments
      .slice(0, index)
      .reduce(
        (sum, previous) => sum + previous.share * DONUT_CIRCUMFERENCE,
        0,
      );
    return { ...segment, length, offset };
  });

  return (
    <figure
      data-dashboard-panel
      className="glass relative flex h-full flex-col gap-5 overflow-hidden rounded-2xl p-5 sm:p-6"
    >
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <span className="eyebrow">Stock distribution</span>
          <h2 className="text-xl">Where inventory lives</h2>
        </div>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-900 text-white">
          <Warehouse aria-hidden="true" className="h-4 w-4" />
        </span>
      </header>

      {distribution.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-300 bg-white/45 px-4 py-8 text-center text-sm text-ink-500">
          No stock balances yet. Record a receipt to see the distribution by
          warehouse.
        </p>
      ) : (
        <div className="grid flex-1 gap-6 sm:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] sm:items-center">
          <div className="relative mx-auto h-48 w-48 shrink-0">
            <svg
              aria-hidden="true"
              viewBox="0 0 140 140"
              className="h-full w-full"
            >
              <circle
                cx="70"
                cy="70"
                r={DONUT_RADIUS}
                fill="none"
                stroke="rgb(0 0 0 / 0.07)"
                strokeWidth="16"
              />
              <g data-donut>
                {arcs.map((arc) =>
                  arc.length > 0 ? (
                    <circle
                      key={arc.entry.warehouseId}
                      cx="70"
                      cy="70"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke={arc.shade}
                      strokeWidth="16"
                      strokeDasharray={`${arc.length} ${DONUT_CIRCUMFERENCE}`}
                      strokeDashoffset={-arc.offset}
                      transform="rotate(-90 70 70)"
                    />
                  ) : null,
                )}
              </g>
            </svg>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <span className="font-display text-2xl font-semibold leading-none tabular-nums text-ink-950">
                {formatQuantity(total)}
              </span>
              <span className="mt-1 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-ink-500">
                Total units
              </span>
            </div>
          </div>

          <ul className="min-w-0 space-y-3" aria-label="Stock by warehouse">
            {arcs.map((arc) => (
              <li
                key={arc.entry.warehouseId}
                className="flex items-center justify-between gap-3"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: arc.shade }}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink-900">
                      {arc.entry.warehouseName}
                    </span>
                    <span className="block text-[0.625rem] font-bold uppercase tracking-[0.12em] text-ink-500">
                      {arc.entry.warehouseCode}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-semibold tabular-nums text-ink-950">
                    {formatQuantity(arc.quantity)}
                  </span>
                  <span className="block text-[0.625rem] font-semibold tabular-nums text-ink-500">
                    {Math.round(arc.share * 100)}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </figure>
  );
}

function MovementMixChart({
  movements,
}: {
  movements: readonly RecentMovement[];
}) {
  const mix = useMemo(() => {
    const counts = new Map<string, number>();
    for (const movement of movements) {
      counts.set(movement.type, (counts.get(movement.type) ?? 0) + 1);
    }
    const max = Math.max(1, ...counts.values());
    return MOVEMENT_TYPE_OPTIONS.map((option) => {
      const count = counts.get(option.value) ?? 0;
      return {
        type: option.value,
        label: option.label,
        count,
        width: (count / max) * 100,
      };
    });
  }, [movements]);

  return (
    <figure
      data-dashboard-panel
      className="glass relative flex h-full flex-col gap-5 overflow-hidden rounded-2xl p-5 sm:p-6"
    >
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <span className="eyebrow">Recent activity</span>
          <h2 className="text-xl">Movement mix</h2>
        </div>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-900 text-white">
          <Activity aria-hidden="true" className="h-4 w-4" />
        </span>
      </header>

      {movements.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-300 bg-white/45 px-4 py-8 text-center text-sm text-ink-500">
          No stock movements recorded yet. Recent receipts, issues, transfers,
          and adjustments will appear here.
        </p>
      ) : (
        <ul className="flex flex-1 flex-col justify-center gap-4">
          {mix.map((item) => (
            <li key={item.type} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-ink-800">
                  {item.label}
                </span>
                <span className="text-xs font-semibold tabular-nums text-ink-500">
                  {item.count} {item.count === 1 ? 'movement' : 'movements'}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2 overflow-hidden rounded-full bg-ink-200/70"
              >
                <div
                  data-dashboard-bar
                  className="h-full origin-left rounded-full bg-[linear-gradient(90deg,#111111_0%,#6b6b6b_70%,#bdbdbd_100%)]"
                  style={{ width: `${item.width}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}

function RecentMovementsPanel({
  movements,
  canViewStock,
}: {
  movements: readonly RecentMovement[];
  canViewStock: boolean;
}) {
  return (
    <section
      data-dashboard-panel
      className="relative space-y-4 rounded-2xl border-white/70 p-5 sm:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="eyebrow">Activity log</span>
          <h2 className="text-xl">Recent stock movements</h2>
        </div>
        {canViewStock && (
          <Link
            to="/stock/movements"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-700 no-underline hover:text-ink-950 hover:no-underline"
          >
            View history
            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        )}
      </header>

      {movements.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-300 bg-white/45 px-4 py-8 text-center text-sm text-ink-500">
          No recent stock movements.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {movements.slice(0, 8).map((movement) => (
            <li
              key={movement.id}
              className="glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-900 text-white">
                  <Clock aria-hidden="true" className="h-4 w-4" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={movementTone(movement.type)}>
                      {movementTypeLabel(movement.type)}
                    </Badge>
                    <span className="truncate text-sm font-semibold text-ink-900">
                      {movement.reference ?? 'No reference'}
                    </span>
                  </div>
                  <p className="text-xs text-ink-500">
                    {movement.createdByName} ·{' '}
                    <time dateTime={movement.occurredAt}>
                      {formatReportDateTime(movement.occurredAt)}
                    </time>
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-ink-200/80 bg-white/55 px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-700">
                {movement.entryCount}{' '}
                {movement.entryCount === 1 ? 'entry' : 'entries'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LowStockPanel({
  enabled,
  lowStockCount,
}: {
  enabled: boolean;
  lowStockCount: number | undefined;
}) {
  const canReadInventory = useHasPermission('inventory.read');
  const lowStockQuery = useQuery({
    ...lowStockQueryOptions(),
    enabled: enabled && canReadInventory,
  });
  const lowStockItems = lowStockQuery.data ?? [];

  if (!enabled || !canReadInventory) {
    return null;
  }

  return (
    <section
      data-dashboard-panel
      className="relative space-y-4 rounded-2xl border-white/70 p-5 sm:p-6"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="eyebrow">Needs attention</span>
          <h2 className="text-xl">Low stock alerts</h2>
        </div>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800">
          <TriangleAlert aria-hidden="true" className="h-4 w-4" />
        </span>
      </header>

      {lowStockQuery.isPending ? (
        <div className="space-y-2.5" role="status" aria-label="Loading low stock alerts">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-14 animate-pulse rounded-xl bg-white/50"
            />
          ))}
        </div>
      ) : lowStockQuery.isError ? (
        <p role="alert">
          {formatApiError(
            lowStockQuery.error,
            'Failed to load low stock items.',
          )}
        </p>
      ) : lowStockItems.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-300 bg-white/45 px-4 py-6 text-center text-sm text-ink-500">
          {lowStockCount === 0
            ? 'All products are above their reorder levels.'
            : 'No low stock items found in the current balances.'}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {lowStockItems.slice(0, 5).map((item) => (
            <li
              key={item.id}
              className="glass-subtle flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-900">
                  {item.productName}
                </p>
                <p className="truncate text-[0.6875rem] text-ink-500">
                  {item.productSku} · {item.warehouseName}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums text-ink-950">
                  {formatQuantity(numericValue(item.quantity))}
                </p>
                <p className="text-[0.625rem] text-ink-500">
                  reorder {formatQuantity(numericValue(item.reorderLevel ?? '0'))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function QuickLinksPanel() {
  const membership = useSelector((state: { session: SessionState }) =>
    selectActiveMembership(state),
  );
  const items = visibleWorkspaceNavigation(membership?.permissions);

  return (
    <section
      data-dashboard-panel
      className="relative space-y-4 rounded-2xl border-white/70 p-5 sm:p-6"
    >
      <header className="space-y-1">
        <span className="eyebrow">Your workspace</span>
        <h2 className="text-xl">Move through your day</h2>
      </header>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-300 bg-white/45 px-4 py-6 text-center text-sm text-ink-500">
          Your membership does not grant access to any workspace modules.
        </p>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="glass-subtle group flex h-full items-center gap-3 rounded-xl px-3.5 py-3 text-ink-900 no-underline transition hover:-translate-y-0.5 hover:text-ink-950 hover:no-underline"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-900 text-white transition group-hover:bg-brand-700">
                  <WorkspaceIcon route={item.to} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block text-sm font-semibold">
                    {item.label}
                  </strong>
                  <span className="block text-xs leading-5 text-ink-500">
                    {item.description}
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-ink-800"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function WorkspaceDashboard() {
  const mainRef = useRef<HTMLElement>(null);
  const membership = useSelector((state: { session: SessionState }) =>
    selectActiveMembership(state),
  );
  const activeOrgId = useSelector((state: { session: SessionState }) =>
    selectActiveOrgId(state),
  );
  const canReadReports = useHasPermission('reports.read');
  const canReadInventory = useHasPermission('inventory.read');
  const organizationsQuery = useQuery(organizationsQueryOptions());
  const dashboardQuery = useQuery({
    ...dashboardQueryOptions(),
    enabled: canReadReports,
  });

  const items = visibleWorkspaceNavigation(membership?.permissions);
  const primaryModule = items.find((item) => item.to === '/stock') ?? items[0];
  const roleLabel = membership?.roles.length
    ? membership.roles.join(', ')
    : 'Workspace member';
  const activeOrganization = organizationsQuery.data?.find(
    (organization) => organization.id === activeOrgId,
  );
  const dashboard = dashboardQuery.data;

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
        );
    },
    { scope: mainRef },
  );

  useGSAP(
    () => {
      if (
        prefersReducedMotion() ||
        !mainRef.current ||
        !dashboardQuery.data
      ) {
        return;
      }

      const timeline = gsap.timeline({ defaults: { ease: 'power4.out' } });
      timeline
        .from(
          '[data-home-stat]',
          { y: 14, autoAlpha: 0, duration: 0.55, stagger: 0.07 },
          '-=0.1',
        )
        .from(
          '[data-dashboard-panel]',
          { y: 20, autoAlpha: 0, duration: 0.7, stagger: 0.09 },
          '-=0.4',
        )
        .fromTo(
          '[data-dashboard-bar]',
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: 'left center',
            duration: 0.9,
            stagger: 0.07,
            ease: 'power3.out',
            clearProps: 'transform',
          },
          '-=0.5',
        )
        .from(
          '[data-donut]',
          {
            rotate: -24,
            scale: 0.9,
            autoAlpha: 0,
            duration: 0.9,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.8',
        );

      gsap.utils
        .toArray<HTMLElement>('[data-counter]', mainRef.current)
        .forEach((element) => {
          const target = Number(element.dataset.counter ?? 0);
          if (!Number.isFinite(target)) return;
          const decimals = Number(element.dataset.counterDecimals ?? 0);
          const state = { value: 0 };
          const formatter = new Intl.NumberFormat('en-US', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          });
          element.textContent = formatter.format(0);
          gsap.to(state, {
            value: target,
            duration: 1.3,
            delay: 0.55,
            ease: 'power2.out',
            onUpdate: () => {
              element.textContent = formatter.format(state.value);
            },
            onComplete: () => {
              element.textContent = formatter.format(target);
            },
          });
        });
    },
    { dependencies: [dashboardQuery.data], scope: mainRef },
  );

  const totalStockQuantity = dashboard
    ? formatQuantity(numericValue(dashboard.totalStockQuantity))
    : null;
  const inventoryValue = dashboard
    ? formatCurrency(
        dashboard.inventoryValue,
        activeOrganization?.defaultCurrency,
      )
    : null;

  return (
    <main ref={mainRef} className="gap-4 sm:gap-7">
      <section className="hero-surface relative space-y-0 overflow-hidden border-transparent p-5 text-white shadow-[0_36px_80px_-46px_rgb(0_0_0/0.85)] sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-12 h-44 w-44 rounded-full border border-brand-400/25"
        />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:items-end">
          <div className="space-y-5">
            <span
              data-home-fade
              className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-brand-200"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              Workspace dashboard
            </span>
            <div className="space-y-3">
              <h1 className="max-w-2xl text-3xl font-semibold leading-[1.08] text-white sm:text-5xl sm:leading-[1.06]">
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
                {activeOrganization
                  ? `Welcome back to ${activeOrganization.name}.`
                  : 'Welcome back.'}{' '}
                Your stock health, movement activity, and catalog stats are
                gathered in one calm overview.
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
              {canReadReports && (
                <Link
                  to="/reports"
                  className="glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white no-underline transition hover:bg-white/10 hover:no-underline"
                >
                  View reports
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          <dl className="glass-dark-subtle grid grid-cols-1 gap-3 rounded-2xl p-4 sm:p-5">
            <div
              data-home-fade
              className="flex items-center justify-between gap-4 border-b border-white/10 pb-3"
            >
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-white/55">
                Active role
              </dt>
              <dd className="text-sm font-semibold text-white">{roleLabel}</dd>
            </div>
            <div
              data-home-fade
              className="flex items-center justify-between gap-4 border-b border-white/10 pb-3"
            >
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-white/55">
                Organization
              </dt>
              <dd className="max-w-[11rem] truncate text-sm font-semibold text-white">
                {activeOrganization?.name ?? '—'}
              </dd>
            </div>
            <div data-home-fade className="flex items-center justify-between gap-4">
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

      {!canReadReports ? (
        <section className="relative space-y-4 rounded-2xl border-white/70 p-5 sm:p-6">
          <header className="space-y-1">
            <span className="eyebrow">Analytics access</span>
            <h2 className="text-xl">Dashboard analytics are restricted</h2>
          </header>
          <p className="max-w-2xl text-sm leading-6 text-ink-600">
            Your role does not include the reports permission, so inventory
            charts and organization-wide stats are hidden. You can still jump
            into the modules available to you below.
          </p>
          <QuickLinksPanel />
        </section>
      ) : dashboardQuery.isPending ? (
        <div
          className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1"
          role="status"
          aria-label="Loading workspace dashboard"
        >
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="glass h-36 animate-pulse rounded-2xl"
            />
          ))}
        </div>
      ) : dashboardQuery.isError ? (
        <section className="relative space-y-4 rounded-2xl border-white/70 p-5 sm:p-6">
          <header className="space-y-1">
            <span className="eyebrow">Dashboard</span>
            <h2 className="text-xl">We could not load your overview</h2>
          </header>
          <p role="alert">
            {formatApiError(
              dashboardQuery.error,
              'Failed to load dashboard summary.',
            )}
          </p>
          <Button
            type="button"
            variant="primary"
            onClick={() => void dashboardQuery.refetch()}
          >
            Try again
          </Button>
        </section>
      ) : dashboard ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
            <StatCard
              label="On hand"
              value={totalStockQuantity ?? '0'}
              hint="Total quantity across warehouses"
              icon={Boxes}
            />
            <StatCard
              label="Value"
              value={inventoryValue ?? '0.00'}
              hint="Current stock valuation"
              icon={Wallet}
            />
            <StatCard
              label="Low stock"
              value={formatQuantity(dashboard.lowStockCount)}
              hint="Below their reorder level"
              icon={TriangleAlert}
              iconClassName="bg-amber-100 text-amber-800"
              counter={dashboard.lowStockCount}
            />
            <StatCard
              label="Products"
              value={formatQuantity(dashboard.activeProducts)}
              hint={`${formatQuantity(dashboard.totalProducts)} total products`}
              icon={Package}
              counter={dashboard.activeProducts}
            />
            <StatCard
              label="Warehouses"
              value={formatQuantity(dashboard.activeWarehouses)}
              hint={`${formatQuantity(dashboard.totalWarehouses)} total warehouses`}
              icon={Warehouse}
              counter={dashboard.activeWarehouses}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <StockDistributionChart
              distribution={dashboard.stockDistribution}
            />
            <MovementMixChart movements={dashboard.recentMovements} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:items-start">
            <RecentMovementsPanel
              movements={dashboard.recentMovements}
              canViewStock={
                canReadInventory || items.some((item) => item.to === '/stock')
              }
            />
            <LowStockPanel
              enabled={canReadReports}
              lowStockCount={dashboard.lowStockCount}
            />
          </div>

          <QuickLinksPanel />
        </>
      ) : null}
    </main>
  );
}
