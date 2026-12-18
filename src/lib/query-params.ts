export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

/**
 * Parses and safely clamps page and limit query parameters.
 */
export function parsePaginationParams(
  searchParams: URLSearchParams,
  options?: { defaultLimit?: number; maxLimit?: number }
): PaginationParams {
  const defaultLimit = options?.defaultLimit ?? 25;
  const maxLimit = options?.maxLimit ?? 100;

  const rawPage = Number(searchParams.get("page"));
  const rawLimit = Number(searchParams.get("limit"));

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.trunc(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(maxLimit, Math.trunc(rawLimit))
      : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

/**
 * Resolves a whitelisted sort field and direction from query parameters.
 */
export function parseSortParams<T extends string>(
  searchParams: URLSearchParams,
  allowedFields: readonly T[],
  defaultField: T,
  defaultOrder: "asc" | "desc" = "desc"
): { sortBy: T; order: "asc" | "desc" } {
  const candidate = searchParams.get("sortBy") as T | null;
  const sortBy = candidate && allowedFields.includes(candidate) ? candidate : defaultField;
  const rawOrder = searchParams.get("order")?.toLowerCase();
  const order = rawOrder === "asc" || rawOrder === "desc" ? rawOrder : defaultOrder;
  return { sortBy, order };
}
