import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UUIDSchema } from '@stockflow/contracts';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import {
  datetimeLocalToIso,
  isoToDatetimeLocal,
} from '@inventory/model/inventory.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import { getPageMeta } from '@shared/lib/search.js';
import { DataTable } from '@shared/ui/DataTable.js';
import { FilterActions, FilterInput } from '@shared/ui/Filters.js';
import { PageSummary } from '@shared/ui/PageSummary.js';
import { Pagination } from '@shared/ui/Pagination.js';
import {
  auditHistoryQueryOptions,
  type AuditLog,
} from '../api/reporting.queries.js';
import {
  auditActorLabel,
  formatAuditPayload,
  formatReportDateTime,
} from '../model/reporting.forms.js';
import {
  DEFAULT_REPORT_PAGE_SIZE,
  auditHistorySearchToQuery,
  clearAuditFiltersSearch,
  hasAuditFilters,
  type ReportingSearch,
} from '../model/reporting-search.js';

const auditTableFeatures = tableFeatures({});
const auditColumnHelper = createColumnHelper<
  typeof auditTableFeatures,
  AuditLog
>();
const EMPTY_AUDIT_LOGS: AuditLog[] = [];

interface AuditFilterFormProps {
  search: ReportingSearch;
  hasFilters: boolean;
  onSearchChange: (search: ReportingSearch) => void;
}

function AuditFilterForm({
  search,
  hasFilters,
  onSearchChange,
}: AuditFilterFormProps) {
  const [draftMemberId, setDraftMemberId] = useState(
    search.auditMemberId ?? '',
  );
  const [draftAction, setDraftAction] = useState(search.auditAction ?? '');
  const [draftEntityType, setDraftEntityType] = useState(
    search.auditEntityType ?? '',
  );
  const [draftFrom, setDraftFrom] = useState(
    isoToDatetimeLocal(search.auditFrom),
  );
  const [draftTo, setDraftTo] = useState(isoToDatetimeLocal(search.auditTo));
  const [filterError, setFilterError] = useState<string | null>(null);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const memberId = draftMemberId.trim();
        if (memberId && !UUIDSchema.safeParse(memberId).success) {
          setFilterError('Member ID must be a valid UUID.');
          return;
        }
        const action = draftAction.trim();
        const entityType = draftEntityType.trim();
        const from = datetimeLocalToIso(draftFrom);
        const to = datetimeLocalToIso(draftTo);
        if (from && to && from > to) {
          setFilterError('From date must be before or equal to To date.');
          return;
        }
        setFilterError(null);
        const nextSearch = clearAuditFiltersSearch(search);
        onSearchChange({
          ...nextSearch,
          ...(memberId ? { auditMemberId: memberId } : {}),
          ...(action ? { auditAction: action } : {}),
          ...(entityType ? { auditEntityType: entityType } : {}),
          ...(from ? { auditFrom: from } : {}),
          ...(to ? { auditTo: to } : {}),
        });
      }}
    >
      <FilterInput
        id="audit-filter-member"
        name="memberId"
        label="Member ID"
        value={draftMemberId}
        onChange={setDraftMemberId}
      />

      <FilterInput
        id="audit-filter-action"
        name="action"
        label="Action"
        value={draftAction}
        onChange={setDraftAction}
      />

      <FilterInput
        id="audit-filter-entity-type"
        name="entityType"
        label="Entity type"
        value={draftEntityType}
        onChange={setDraftEntityType}
      />

      <FilterInput
        id="audit-filter-from"
        name="from"
        label="From"
        type="datetime-local"
        value={draftFrom}
        onChange={setDraftFrom}
      />

      <FilterInput
        id="audit-filter-to"
        name="to"
        label="To"
        type="datetime-local"
        value={draftTo}
        onChange={setDraftTo}
      />

      {filterError && <p role="alert">{filterError}</p>}
      <FilterActions
        submitLabel="Apply audit filters"
        clearLabel="Clear audit filters"
        hasFilters={hasFilters}
        onClear={() => {
          setDraftMemberId('');
          setDraftAction('');
          setDraftEntityType('');
          setDraftFrom('');
          setDraftTo('');
          setFilterError(null);
          onSearchChange(clearAuditFiltersSearch(search));
        }}
      />
    </form>
  );
}

export interface AuditHistoryPanelProps {
  search: ReportingSearch;
  onSearchChange: (search: ReportingSearch) => void;
}

export function AuditHistoryPanel({
  search,
  onSearchChange,
}: AuditHistoryPanelProps) {
  const filters = auditHistorySearchToQuery(search);
  const auditQuery = useQuery(auditHistoryQueryOptions(filters));

  const logs = auditQuery.data?.items ?? EMPTY_AUDIT_LOGS;
  const total = auditQuery.data?.total ?? 0;
  const { page, limit, totalPages } = getPageMeta(
    filters,
    total,
    DEFAULT_REPORT_PAGE_SIZE,
  );
  const hasFilters = hasAuditFilters(search);

  const columns = useMemo(
    () =>
      auditColumnHelper.columns([
        auditColumnHelper.display({
          id: 'createdAt',
          header: 'Created',
          cell: ({ row }) => (
            <time dateTime={row.original.createdAt}>
              {formatReportDateTime(row.original.createdAt)}
            </time>
          ),
        }),
        auditColumnHelper.display({
          id: 'actor',
          header: 'Actor',
          cell: ({ row }) => auditActorLabel(row.original),
        }),
        auditColumnHelper.display({
          id: 'action',
          header: 'Action',
          cell: ({ row }) => <code>{row.original.action}</code>,
        }),
        auditColumnHelper.display({
          id: 'entity',
          header: 'Entity',
          cell: ({ row }) => (
            <>
              <code>{row.original.entityType}</code>
              {row.original.entityId ? (
                <>
                  {' '}
                  <code>{row.original.entityId}</code>
                </>
              ) : null}
            </>
          ),
        }),
        auditColumnHelper.display({
          id: 'details',
          header: 'Details',
          cell: ({ row }) => {
            const log = row.original;
            return (
              <details>
                <summary>Inspect audit entry</summary>
                <dl>
                  <dt>Request ID</dt>
                  <dd>{log.requestId ?? '—'}</dd>
                  <dt>IP address</dt>
                  <dd>{log.ipAddress ?? '—'}</dd>
                  <dt>User agent</dt>
                  <dd>{log.userAgent ?? '—'}</dd>
                </dl>
                <h4>Before</h4>
                <pre>{formatAuditPayload(log.before)}</pre>
                <h4>After</h4>
                <pre>{formatAuditPayload(log.after)}</pre>
                <h4>Metadata</h4>
                <pre>{formatAuditPayload(log.metadata)}</pre>
              </details>
            );
          },
        }),
      ]),
    [],
  );
  const table = useTable({
    features: auditTableFeatures,
    columns,
    data: logs,
  });

  const goToPage = (nextPage: number) => {
    const nextSearch: ReportingSearch = { ...search };
    if (nextPage > 1) {
      nextSearch.auditPage = nextPage;
    } else {
      delete nextSearch.auditPage;
    }
    onSearchChange(nextSearch);
  };

  return (
    <section>
      <header className="space-y-1">
        <h2>Audit history</h2>
        <p>
          Inspect recorded business actions, changes to important records, and
          rejected synchronization operations.
        </p>
      </header>
      <AuditFilterForm
        key={`${search.auditMemberId ?? ''}|${search.auditAction ?? ''}|${
          search.auditEntityType ?? ''
        }|${search.auditFrom ?? ''}|${search.auditTo ?? ''}`}
        search={search}
        hasFilters={hasFilters}
        onSearchChange={onSearchChange}
      />

      {auditQuery.isPending && (
        <p className="text-slate-500">Loading audit history...</p>
      )}
      {auditQuery.isError && (
        <p role="alert">
          {formatApiError(auditQuery.error, 'Failed to load audit history.')}
        </p>
      )}
      {auditQuery.isSuccess && logs.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500">
          No audit entries found.
        </p>
      )}
      {auditQuery.isSuccess && logs.length > 0 && (
        <>
          <PageSummary
            page={page}
            limit={limit}
            total={total}
            noun="audit entries"
          />
          <DataTable table={table} />

          <Pagination
            ariaLabel="Audit history pages"
            page={page}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
        </>
      )}
    </section>
  );
}
