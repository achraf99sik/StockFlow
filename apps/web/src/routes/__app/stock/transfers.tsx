import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { StockTransferForm } from '@inventory/components/StockTransferForm.js';

export const Route = createFileRoute('/__app/stock/transfers')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'inventory.write');
  },
  component: StockTransfersPage,
});

function StockTransfersPage() {
  return <StockTransferForm />;
}
