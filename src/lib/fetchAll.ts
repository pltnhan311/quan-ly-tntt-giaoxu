// Supabase returns at most 1000 rows per request. This helper reads every page so that
// larger tables (for example a full year of attendance) are not silently cut off.
//
// The page function must return rows in a stable order (add a unique column such as `id`
// as the last ordering key), otherwise rows can repeat or be skipped between pages.

const PAGE_SIZE = 1000;

interface PageResult<T> {
  data: T[] | null;
  error: { message: string } | null;
}

export async function fetchAllRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<PageResult<T>>,
): Promise<T[]> {
  const rows: T[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1);
    if (error) throw error;

    const page = data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }

  return rows;
}
