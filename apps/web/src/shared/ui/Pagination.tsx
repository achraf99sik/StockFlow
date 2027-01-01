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
      className="grid grid-cols-2 items-center gap-3 border-t border-ink-200 pt-4 sm:flex sm:flex-wrap sm:justify-between"
    >
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="w-full sm:w-auto"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Previous page
      </Button>
      <p className="order-first col-span-2 text-center text-sm font-medium text-ink-600 sm:order-none">
        Page {page} of {totalPages}
      </p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="w-full sm:w-auto"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next page
        <ChevronRight aria-hidden="true" className="h-4 w-4" />
      </Button>
    </nav>
  );
}
