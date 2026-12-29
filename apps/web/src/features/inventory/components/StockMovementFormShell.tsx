import type { ReactNode } from 'react';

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
      <h2>{title}</h2>
      <p>{description}</p>
      {feedback && <p role="status">{feedback}</p>}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {referenceLoading && <p>Loading products and warehouses...</p>}
        {referenceError && <p role="alert">{referenceError}</p>}

        {children}

        {serverError && <p role="alert">{serverError}</p>}

        <button type="submit" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </button>
      </form>
    </section>
  );
}
