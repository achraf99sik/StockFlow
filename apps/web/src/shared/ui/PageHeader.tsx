import type { ReactNode } from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: PageHeaderProps) {
  return (
    <header className="relative overflow-hidden rounded-2xl border border-brand-100/80 bg-white/95 px-4 py-4 shadow-card sm:px-7 sm:py-6">
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1.5 bg-[linear-gradient(180deg,#111111_0%,#5c5c5c_55%,#bdbdbd_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-brand-500/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-24 h-40 w-40 rounded-full bg-brand-800/10 blur-2xl"
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1>{title}</h1>
          {description && (
            <p className="max-w-2xl text-sm leading-6 text-ink-600">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
