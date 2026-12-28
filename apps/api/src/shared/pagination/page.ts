export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export function mapPage<TSource, TTarget>(
  page: Page<TSource>,
  mapItem: (item: TSource) => TTarget,
): Page<TTarget> {
  return {
    items: page.items.map(mapItem),
    total: page.total,
    page: page.page,
    limit: page.limit,
  };
}
