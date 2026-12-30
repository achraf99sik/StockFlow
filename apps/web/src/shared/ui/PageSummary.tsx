export interface PageSummaryProps {
  page: number;
  limit: number;
  total: number;
  noun: string;
}

export function PageSummary({ page, limit, total, noun }: PageSummaryProps) {
  return (
    <p className="text-sm text-slate-500">
      Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of{' '}
      {total} {noun}.
    </p>
  );
}
