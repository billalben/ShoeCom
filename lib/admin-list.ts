/** Rows per page in the dashboard tables. */
export const ADMIN_PAGE_SIZE = 10;

export type Option = { value: string; label: string };

type Params = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * Read `q`, `sort`, `status` and `page` from a dashboard table's search
 * params. Unknown sort/status values fall back to the first option / "all",
 * so a hand-edited URL can't reach Prisma with an arbitrary value.
 */
export function parseListParams<S extends string, T extends string = never>(
  params: Params,
  sorts: readonly { value: S }[],
  statuses: readonly { value: T }[] = [],
) {
  const q = first(params.q).trim().slice(0, 80);
  const sortValue = first(params.sort);
  const sort = (sorts.find((option) => option.value === sortValue)?.value ??
    sorts[0].value) as S;
  const statusValue = first(params.status);
  const status = statuses.find((option) => option.value === statusValue)
    ?.value as T | undefined;
  const page = Math.max(1, Math.floor(Number(first(params.page)) || 1));
  return { q, sort, status, page };
}

/** Clamp the page to what exists and build Prisma skip/take. */
export function pageWindow(page: number, total: number) {
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const current = Math.min(page, pages);
  return {
    page: current,
    pages,
    skip: (current - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  };
}

/** Same list with another page, keeping q/sort/status. */
export function listHref(
  path: string,
  current: { q: string; sort: string; status?: string },
  page: number,
) {
  const params = new URLSearchParams();
  if (current.q) params.set("q", current.q);
  params.set("sort", current.sort);
  if (current.status) params.set("status", current.status);
  if (page > 1) params.set("page", String(page));
  return `${path}?${params.toString()}`;
}
