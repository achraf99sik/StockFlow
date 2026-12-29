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
      <div>
        <label htmlFor="audit-filter-member">Member ID</label>
        <input
          id="audit-filter-member"
          name="memberId"
          type="text"
          value={draftMemberId}
          onChange={(event) => setDraftMemberId(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="audit-filter-action">Action</label>
        <input
          id="audit-filter-action"
          name="action"
          type="text"
          value={draftAction}
          onChange={(event) => setDraftAction(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="audit-filter-entity-type">Entity type</label>
        <input
          id="audit-filter-entity-type"
          name="entityType"
          type="text"
          value={draftEntityType}
          onChange={(event) => setDraftEntityType(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="audit-filter-from">From</label>
        <input
          id="audit-filter-from"
          name="from"
          type="datetime-local"
          value={draftFrom}
          onChange={(event) => setDraftFrom(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="audit-filter-to">To</label>
        <input
          id="audit-filter-to"
          name="to"
          type="datetime-local"
          value={draftTo}
          onChange={(event) => setDraftTo(event.target.value)}
        />
      </div>

      {filterError && <p role="alert">{filterError}</p>}
      <button type="submit">Apply audit filters</button>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setDraftMemberId('');
            setDraftAction('');
            setDraftEntityType('');
            setDraftFrom('');
            setDraftTo('');
            setFilterError(null);
            onSearchChange(clearAuditFiltersSearch(search));
          }}
        >
          Clear audit filters
        </button>
      )}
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
  const page = filters.page ?? 1;
  const limit = filters.limit ?? DEFAULT_REPORT_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / limit));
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
      <h2>Audit history</h2>
      <p>
        Inspect recorded business actions, changes to important records, and
        rejected synchronization operations.
      </p>
      <AuditFilterForm
        key={`${search.auditMemberId ?? ''}|${search.auditAction ?? ''}|${
          search.auditEntityType ?? ''
        }|${search.auditFrom ?? ''}|${search.auditTo ?? ''}`}
        search={search}
        hasFilters={hasFilters}
        onSearchChange={onSearchChange}
      />

      {auditQuery.isPending && <p>Loading audit history...</p>}
      {auditQuery.isError && (
        <p role="alert">
          {formatApiError(
            auditQuery.error,
            'Failed to load audit history.',
          )}
        </p>
      )}
      {auditQuery.isSuccess && logs.length === 0 && (
        <p>No audit entries found.</p>
      )}
      {auditQuery.isSuccess && logs.length > 0 && (
        <>
          <p>
            Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of{' '}
            {total} audit entries.
          </p>
          <table>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} scope="col">
                      {header.isPlaceholder ? null : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <nav aria-label="Audit history pages">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => goToPage(page - 1)}
            >
              Previous page
            </button>
            <p>
              Page {page} of {totalPages}
            </p>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => goToPage(page + 1)}
            >
              Next page
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
