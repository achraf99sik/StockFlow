import type { CatalogWarehouse } from '@catalog/api/catalog.queries.js';
import { warehouseLabel } from '@catalog/model/catalog.labels.js';
import type { CountingSession } from '../api/counting.queries.js';
import {
  countingStatusLabel,
  formatCountDateTime,
} from '../model/counting.forms.js';

export interface CountSessionSummaryProps {
  session: CountingSession;
  warehousesById: ReadonlyMap<string, CatalogWarehouse>;
}

export function CountSessionSummary({
  session,
  warehousesById,
}: CountSessionSummaryProps) {
  return (
    <>
      <dt>Warehouse</dt>
      <dd>{warehouseLabel(warehousesById, session.warehouseId)}</dd>
      <dt>Status</dt>
      <dd>{countingStatusLabel(session.status)}</dd>
      <dt>Started</dt>
      <dd>
        <time dateTime={session.startedAt ?? session.createdAt}>
          {formatCountDateTime(session.startedAt ?? session.createdAt)}
        </time>
      </dd>
    </>
  );
}
