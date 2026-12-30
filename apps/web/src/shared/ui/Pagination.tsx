import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button.js';

export interface PaginationProps {
  ariaLabel: string;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  ariaLabel,
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4"
    >
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Previous page
      </Button>
      <p className="text-sm font-medium text-slate-600">
        Page {page} of {totalPages}
      </p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next page
        <ChevronRight aria-hidden="true" className="h-4 w-4" />
      </Button>
    </nav>
  );
}
