import { useMemo } from 'react';

export function useIndexById<T extends { id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  return useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
}
