import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { StockReceiptForm } from '@inventory/components/StockReceiptIssueForm.js';

export const Route = createFileRoute('/__app/stock/receipts')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'inventory.write');
  },
  component: StockReceiptsPage,
});

function StockReceiptsPage() {
  return <StockReceiptForm />;
}
