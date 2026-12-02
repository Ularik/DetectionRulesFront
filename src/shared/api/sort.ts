/**
 * Сортировка списков правил на backend (GET /rules/, /correlation-rules/, /supersession-rules/):
 * name — по названию (description), created_at — по дате создания; по умолчанию created_at desc
 */
export type ListSortBy = "created_at" | "name";
export type ListSortOrder = "asc" | "desc";

export interface ListSortParams {
  sort_by: ListSortBy;
  sort_order: ListSortOrder;
}

export const DEFAULT_LIST_SORT: ListSortParams = { sort_by: "created_at", sort_order: "desc" };
