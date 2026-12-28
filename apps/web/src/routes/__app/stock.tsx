import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';

export const Route = createFileRoute('/__app/stock')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'inventory.read');
  },
  component: StockPage,
});

function StockPage() {
  return (
    <main>
      <h1>Stock</h1>
      <p>Record stock movements and review balances and history.</p>
    </main>
  );
}
