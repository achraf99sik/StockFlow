import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { warehousesQueryOptions } from '@catalog/api/catalog.queries.js';
import {
  datetimeLocalToIso,
  isoToDatetimeLocal,
} from '@inventory/model/inventory.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import {
  clearReportFiltersSearch,
  hasReportFilters,
  type ReportingSearch,
} from '../model/reporting-search.js';

interface ReportFilterFormProps {
  search: ReportingSearch;
  warehouses: ReturnType<typeof useWarehouses>['warehouses'];
  hasFilters: boolean;
  onSearchChange: (search: ReportingSearch) => void;
}

function useWarehouses() {
  const warehousesQuery = useQuery(warehousesQueryOptions());
  return {
    warehouses: warehousesQuery.data ?? [],
    warehousesQuery,
  };
}

function ReportFilterForm({
  search,
  warehouses,
  hasFilters,
  onSearchChange,
}: ReportFilterFormProps) {
  const [draftWarehouseId, setDraftWarehouseId] = useState(
    search.warehouseId ?? '',
  );
  const [draftFrom, setDraftFrom] = useState(isoToDatetimeLocal(search.from));
  const [draftTo, setDraftTo] = useState(isoToDatetimeLocal(search.to));
  const [filterError, setFilterError] = useState<string | null>(null);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const from = datetimeLocalToIso(draftFrom);
        const to = datetimeLocalToIso(draftTo);
        if (from && to && from > to) {
          setFilterError('From date must be before or equal to To date.');
          return;
        }
        setFilterError(null);
        const nextSearch = clearReportFiltersSearch(search);
        onSearchChange({
          ...nextSearch,
          ...(draftWarehouseId ? { warehouseId: draftWarehouseId } : {}),
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
        });
      }}
    >
      <div>
        <label htmlFor="report-filter-warehouse">Warehouse</label>
        <select
          id="report-filter-warehouse"
          name="warehouseId"
          value={draftWarehouseId}
          onChange={(event) => setDraftWarehouseId(event.target.value)}
        >
          <option value="">All warehouses</option>
          {warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name} ({warehouse.code})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="report-filter-from">From</label>
        <input
          id="report-filter-from"
          name="from"
          type="datetime-local"
          value={draftFrom}
          onChange={(event) => setDraftFrom(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="report-filter-to">To</label>
        <input
          id="report-filter-to"
          name="to"
          type="datetime-local"
          value={draftTo}
          onChange={(event) => setDraftTo(event.target.value)}
        />
      </div>

      {filterError && <p role="alert">{filterError}</p>}
      <button type="submit">Apply filters</button>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setDraftWarehouseId('');
            setDraftFrom('');
            setDraftTo('');
            setFilterError(null);
            onSearchChange(clearReportFiltersSearch(search));
          }}
        >
          Clear filters
        </button>
      )}
    </form>
  );
}

export interface ReportFiltersProps {
  search: ReportingSearch;
  onSearchChange: (search: ReportingSearch) => void;
}

export function ReportFilters({
  search,
  onSearchChange,
}: ReportFiltersProps) {
  const { warehouses, warehousesQuery } = useWarehouses();
  const hasFilters = hasReportFilters(search);

  return (
    <section>
      <h2>Report filters</h2>
      <p>
        Filters apply to the dashboard, inventory report, and inventory CSV
        export.
      </p>
      <ReportFilterForm
        key={`${search.warehouseId ?? ''}|${search.from ?? ''}|${
          search.to ?? ''
        }`}
        search={search}
        warehouses={warehouses}
        hasFilters={hasFilters}
        onSearchChange={onSearchChange}
      />
      {warehousesQuery.isError && (
        <p role="alert">
          {formatApiError(
            warehousesQuery.error,
            'Failed to load warehouse filter options.',
          )}
        </p>
      )}
    </section>
  );
}
