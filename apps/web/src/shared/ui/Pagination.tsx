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
    <nav aria-label={ariaLabel}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous page
      </button>
      <p>
        Page {page} of {totalPages}
      </p>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next page
      </button>
    </nav>
  );
}
