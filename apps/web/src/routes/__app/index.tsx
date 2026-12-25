import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/__app/')({
  component: HomePage,
});

function HomePage() {
  return <h1>StockFlow</h1>;
}
