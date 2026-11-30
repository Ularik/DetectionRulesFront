"use client";

import { useState, type ReactNode } from "react";
import { BookOpen, ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { PaginationControl } from "@/shared/ui/pagination";
import { SearchInput } from "@/shared/ui/search-input";
import { cn } from "@/shared/lib/utils";

// Таблица справочника по макету public/images/attack-types-privilage-categories.jpeg:
// поиск, сортировка по колонкам, выбор строк, действия в строке, пагинация на клиенте

export type ReferenceColumn<T> = {
  key: string;
  header: string;
  render: (item: T) => ReactNode;
  /** Значение для сортировки; без него колонка не сортируется */
  sortValue?: (item: T) => string;
  className?: string;
};

type SortState = { key: string; direction: "asc" | "desc" } | null;

type Props<T> = {
  items: T[];
  getId: (item: T) => string;
  columns: ReferenceColumn<T>[];
  /** Строки, по которым ищет поиск */
  searchText: (item: T) => (string | null | undefined)[];
  searchPlaceholder: string;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  errorText: string;
  emptyText: string;
  /** Кнопки справа от поиска (например, «Добавить») */
  actions?: ReactNode;
  onEdit?: (item: T) => void;
  /** Удаление выбранных строк; без него колонки выбора и кнопок удаления нет */
  onDelete?: (items: T[], clearSelection: () => void) => void;
  isDeleting?: boolean;
  /** Можно ли менять и удалять строку (системные значения — нельзя); по умолчанию — все */
  canModify?: (item: T) => boolean;
  itemLabel: (item: T) => string;
  minWidth?: string;
};

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
const headClass = "px-3 py-3.5 text-left text-[13px] font-semibold whitespace-nowrap text-ink";
const cellClass = "px-3 py-3 text-sm text-ink";
const checkboxClass = "size-4 cursor-pointer rounded border-line accent-brand-light";

export function ReferenceTable<T>({
  items,
  getId,
  columns,
  searchText,
  searchPlaceholder,
  isPending,
  isError,
  onRetry,
  errorText,
  emptyText,
  actions,
  onEdit,
  onDelete,
  isDeleting,
  canModify = () => true,
  itemLabel,
  minWidth = "760px",
}: Props<T>) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const selectable = Boolean(onDelete);
  const hasRowActions = Boolean(onEdit || onDelete);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? items.filter((item) => searchText(item).some((value) => value?.toLowerCase().includes(query)))
    : items;

  const sortColumn = sort && columns.find((column) => column.key === sort.key);
  const sorted = sortColumn?.sortValue
    ? [...filtered].sort((a, b) => {
        const result = sortColumn.sortValue!(a).localeCompare(sortColumn.sortValue!(b), "ru");
        return sort!.direction === "asc" ? result : -result;
      })
    : filtered;

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const selectedItems = items.filter((item) => selected.has(getId(item)));
  // Выбирать для удаления можно только изменяемые строки
  const selectableOnPage = pageItems.filter(canModify);
  const allOnPageSelected =
    selectableOnPage.length > 0 && selectableOnPage.every((item) => selected.has(getId(item)));
  const someOnPageSelected = selectableOnPage.some((item) => selected.has(getId(item)));

  const clearSelection = () => setSelected(new Set());

  const toggleSelected = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const togglePageSelected = () =>
    setSelected((current) => {
      const next = new Set(current);
      selectableOnPage.forEach((item) =>
        allOnPageSelected ? next.delete(getId(item)) : next.add(getId(item)),
      );
      return next;
    });

  const toggleSort = (key: string) =>
    setSort((current) =>
      current?.key !== key
        ? { key, direction: "asc" }
        : current.direction === "asc"
          ? { key, direction: "desc" }
          : null,
    );

  const columnCount = columns.length + (selectable ? 1 : 0) + (hasRowActions ? 1 : 0);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.06)]">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder={searchPlaceholder}
          label="Поиск по справочнику"
          className="max-w-[520px]"
        />
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {onDelete && selectedItems.length > 0 && (
            <button
              type="button"
              onClick={() => onDelete(selectedItems, clearSelection)}
              disabled={isDeleting}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold whitespace-nowrap text-red-600 transition-colors hover:bg-red-100 disabled:opacity-60"
            >
              <Trash2 className="size-4" />
              Удалить ({selectedItems.length})
            </button>
          )}
          {actions}
        </div>
      </div>

      {isError ? (
        <div className="space-y-3 rounded-xl border border-line-muted py-14 text-center">
          <p className="font-semibold text-ink">{errorText}</p>
          <Button variant="outline" onClick={onRetry}>
            Повторить попытку
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line-muted">
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth }}>
              <thead className="border-b border-line-muted bg-surface-muted/60">
                <tr>
                  {selectable && (
                    <th className="w-12 py-3.5 pr-1 pl-4 text-left">
                      <input
                        type="checkbox"
                        aria-label="Выбрать все на странице"
                        checked={allOnPageSelected}
                        ref={(input) => {
                          if (input) input.indeterminate = someOnPageSelected && !allOnPageSelected;
                        }}
                        onChange={togglePageSelected}
                        disabled={!selectableOnPage.length}
                        className={checkboxClass}
                      />
                    </th>
                  )}
                  {columns.map((column) => {
                    const active = sort?.key === column.key;
                    const SortIcon = active && sort.direction === "desc" ? ChevronUp : ChevronDown;
                    return (
                      <th
                        key={column.key}
                        className={cn(headClass, column.className)}
                        aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                      >
                        {column.sortValue ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(column.key)}
                            className="inline-flex items-center gap-1 hover:text-brand-light"
                          >
                            {column.header}
                            <SortIcon className={cn("size-4", active ? "text-brand-light" : "text-ink-muted")} />
                          </button>
                        ) : (
                          column.header
                        )}
                      </th>
                    );
                  })}
                  {hasRowActions && <th className="w-24 pr-4" aria-label="Действия" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-line-muted">
                {isPending ? (
                  Array.from({ length: 5 }).map((_, rowIndex) => (
                    <tr key={rowIndex} className="animate-pulse">
                      {Array.from({ length: columnCount }).map((__, cellIndex) => (
                        <td className="px-3 py-4 first:pl-4" key={cellIndex}>
                          <div className="h-4 w-20 rounded bg-line-muted" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={columnCount} className="px-4 py-14 text-center text-sm text-ink-muted">
                      <BookOpen className="mx-auto mb-2 size-8 text-line" />
                      {items.length ? "По запросу ничего не найдено" : emptyText}
                    </td>
                  </tr>
                ) : (
                  pageItems.map((item) => {
                    const id = getId(item);
                    const isSelected = selected.has(id);
                    const modifiable = canModify(item);
                    return (
                      <tr
                        key={id}
                        aria-selected={isSelected || undefined}
                        className={cn(
                          "group transition-colors",
                          isSelected ? "bg-brand-soft/30" : "hover:bg-surface-muted",
                        )}
                      >
                        {selectable && (
                          <td className="py-3 pr-1 pl-4">
                            <input
                              type="checkbox"
                              aria-label={`Выбрать ${itemLabel(item)}`}
                              checked={isSelected}
                              onChange={() => toggleSelected(id)}
                              disabled={!modifiable}
                              title={modifiable ? undefined : "Системное значение нельзя удалить"}
                              className={cn(checkboxClass, "disabled:cursor-not-allowed disabled:opacity-40")}
                            />
                          </td>
                        )}
                        {columns.map((column) => (
                          <td key={column.key} className={cn(cellClass, column.className)}>
                            {column.render(item)}
                          </td>
                        ))}
                        {hasRowActions && (
                          <td className="py-3 pr-4">
                            <div className="flex items-center justify-end gap-1">
                              {modifiable && onEdit && (
                                <button
                                  type="button"
                                  onClick={() => onEdit(item)}
                                  title="Изменить"
                                  aria-label={`Изменить ${itemLabel(item)}`}
                                  className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-white hover:text-brand-light"
                                >
                                  <Pencil className="size-4" />
                                </button>
                              )}
                              {modifiable && onDelete && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDelete([item], () =>
                                      setSelected((current) => {
                                        const next = new Set(current);
                                        next.delete(id);
                                        return next;
                                      }),
                                    )
                                  }
                                  disabled={isDeleting}
                                  title="Удалить"
                                  aria-label={`Удалить ${itemLabel(item)}`}
                                  className="rounded-md p-1.5 text-red-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!isError && !isPending && sorted.length > 0 && (
        <PaginationControl
          page={currentPage}
          limit={pageSize}
          total={sorted.length}
          onPageChange={setPage}
          onLimitChange={(limit) => {
            setPageSize(limit);
            setPage(1);
          }}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          className="border-t-0 pt-0"
        />
      )}
    </div>
  );
}
