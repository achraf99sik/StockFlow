import type { ReactNode } from 'react';
import { Button } from '@shared/ui/Button.js';

export interface StockMovementFormShellProps {
  title: string;
  description: string;
  feedback: string | null;
  referenceLoading: boolean;
  referenceError: string | null;
  serverError: string | null;
  isPending: boolean;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: () => void;
  children: ReactNode;
}

export function StockMovementFormShell({
  title,
  description,
  feedback,
  referenceLoading,
  referenceError,
  serverError,
  isPending,
  submitLabel,
  pendingLabel,
  onSubmit,
  children,
}: StockMovementFormShellProps) {
  return (
    <section>
      <header className="space-y-1">
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      {feedback && <p role="status">{feedback}</p>}
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {referenceLoading && (
          <p className="text-ink-500">Loading products and warehouses...</p>
        )}
        {referenceError && <p role="alert">{referenceError}</p>}

        <div className="grid gap-5 sm:grid-cols-2">{children}</div>

        {serverError && <p role="alert">{serverError}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending ? pendingLabel : submitLabel}
          </Button>
        </div>
      </form>
    </section>
  );
}
