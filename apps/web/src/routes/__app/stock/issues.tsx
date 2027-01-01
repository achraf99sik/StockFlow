import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { StockIssueForm } from '@inventory/components/StockReceiptIssueForm.js';

export const Route = createFileRoute('/__app/stock/issues')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'inventory.write');
  },
  component: StockIssuesPage,
});

function StockIssuesPage() {
  return <StockIssueForm />;
}
