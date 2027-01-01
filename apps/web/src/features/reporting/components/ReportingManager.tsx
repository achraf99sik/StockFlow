import { useHasPermission } from '@auth/model/usePermission.js';
import {
  reportFiltersToQuery,
  type ReportingSearch,
} from '../model/reporting-search.js';
import { AuditHistoryPanel } from './AuditHistoryPanel.js';
import { DashboardSummaryPanel } from './DashboardSummary.js';
import { InventoryReportPanel } from './InventoryReportPanel.js';
import { ReportFilters } from './ReportFilters.js';

export interface ReportingManagerProps {
  search: ReportingSearch;
  onSearchChange: (search: ReportingSearch) => void;
}

export function ReportingManager({
  search,
  onSearchChange,
}: ReportingManagerProps) {
  const canExport = useHasPermission('reports.export');
  const canReadAudit = useHasPermission('audit.read');

  return (
    <>
      <ReportFilters search={search} onSearchChange={onSearchChange} />
      <DashboardSummaryPanel filters={reportFiltersToQuery(search)} />
      <InventoryReportPanel
        search={search}
        canExport={canExport}
        onSearchChange={onSearchChange}
      />
      {canReadAudit ? (
        <AuditHistoryPanel
          search={search}
          onSearchChange={onSearchChange}
        />
      ) : (
        <section>
          <h2>Audit history</h2>
          <p className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-5 text-ink-600">
            You do not have permission to view audit history.
          </p>
        </section>
      )}
    </>
  );
}
