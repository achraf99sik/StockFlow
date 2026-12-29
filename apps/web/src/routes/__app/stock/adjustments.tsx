import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';
import { StockAdjustmentForm } from '@inventory/index.js';

export const Route = createFileRoute('/__app/stock/adjustments')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'inventory.write');
  },
  component: StockAdjustmentsPage,
});

function StockAdjustmentsPage() {
  return <StockAdjustmentForm />;
}
