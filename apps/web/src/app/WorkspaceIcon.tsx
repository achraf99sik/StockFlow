import {
  BarChart3,
  Boxes,
  ClipboardCheck,
  LayoutDashboard,
  RefreshCw,
  Settings2,
} from 'lucide-react';
import type { WorkspaceRoute } from './navigation.js';

const icons = {
  '/catalog': Boxes,
  '/stock': LayoutDashboard,
  '/counts': ClipboardCheck,
  '/sync': RefreshCw,
  '/reports': BarChart3,
  '/organization': Settings2,
} satisfies Record<WorkspaceRoute, typeof Boxes>;

export function WorkspaceIcon({
  route,
  className,
}: {
  route: WorkspaceRoute;
  className?: string;
}) {
  const Icon = icons[route];
  return <Icon aria-hidden="true" className={className} />;
}
