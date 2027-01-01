export function updatePageSearch<TSearch extends { page?: number }>(
  search: TSearch,
  nextPage: number,
): TSearch {
  const nextSearch = { ...search };
  if (nextPage > 1) {
    nextSearch.page = nextPage;
  } else {
    delete nextSearch.page;
  }
  return nextSearch;
}

export function getPageMeta(
  pagination: { page?: number; limit?: number },
  total: number,
  defaultLimit: number,
) {
  const page = pagination.page ?? 1;
  const limit = pagination.limit ?? defaultLimit;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, totalPages };
}
