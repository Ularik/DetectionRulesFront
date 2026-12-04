"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronRight, FileSearch } from "lucide-react";
import Link from "next/link";
import { PaginationControl } from "@/shared/ui/pagination";
import { PageHeader, pageStackClass } from "@/shared/ui/page-header";
import { DateRangeFilter, PeriodBadge } from "@/shared/ui/filter-bar";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { sameFilterParams } from "@/shared/lib/period";
import { routes } from "@/shared/config";
import {
  getEventDestinationIp,
  getEventHostname,
  getEventOrganization,
  getEventRef,
  getEventSourceIp,
  getEventSourceName,
  getEventTimestamp,
  getEventUser,
  useEvents,
  type WazuhEvent,
} from "@/entities/event";
import { EventsFilter, type EventFilterParams } from "@/features/events-filter";

// Вёрстка по фрейму «Raw data» макета CERT-KG SIEM (Figma 528:4243)

const PAGE_SIZE = 15;

// "2026-10-01 06:53:42" по местному времени
const dateTimeFormatter = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "medium",
});

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date);
}

type SortKey = "time" | "source" | "user" | "source_ip" | "destination_ip" | "hostname" | "organization";

// Таблица с table-fixed: ширины колонок не зависят от содержимого, длинные значения
// (например, hostname агента) обрезаются многоточием, полный текст — в title.
// Ширины в процентах (в сумме ~96% + узкая колонка-стрелка), чтобы свободное место
// делилось между всеми колонками равномерно, а не уходило в одну.
const columns: Array<{
  key: SortKey;
  label: string;
  width: string;
  getValue: (event: WazuhEvent) => string | null;
}> = [
  { key: "time", label: "Время", width: "w-[16%]", getValue: getEventTimestamp },
  { key: "source", label: "Источник", width: "w-[12%]", getValue: getEventSourceName },
  { key: "user", label: "Users", width: "w-[11%]", getValue: getEventUser },
  { key: "source_ip", label: "Source IP", width: "w-[13%]", getValue: getEventSourceIp },
  { key: "destination_ip", label: "Destination IP", width: "w-[13%]", getValue: getEventDestinationIp },
  { key: "hostname", label: "Hostname", width: "w-[17%]", getValue: getEventHostname },
  { key: "organization", label: "Организация", width: "w-[14%]", getValue: getEventOrganization },
];

// Сортировка в пределах загруженной страницы, как в таблице инцидентов
function sortEvents(items: WazuhEvent[], sort: { key: SortKey; direction: "asc" | "desc" } | null) {
  if (!sort) return items;
  const column = columns.find((item) => item.key === sort.key);
  if (!column) return items;
  const factor = sort.direction === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    const left = column.getValue(a) ?? "";
    const right = column.getValue(b) ?? "";
    if (sort.key === "time") {
      return (new Date(left).getTime() - new Date(right).getTime()) * factor || 0;
    }
    return left.localeCompare(right, "ru", { numeric: true }) * factor;
  });
}

const cellClass = "px-3 py-3 text-sm text-ink";

export function EventsTable() {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(PAGE_SIZE);
  const [filters, setFilters] = useState<EventFilterParams>({});
  const [sort, setSort] = useState<{ key: SortKey; direction: "asc" | "desc" } | null>(null);
  const { data, isPending, isFetching, error, refetch } = useEvents({ page, size, ...filters });
  const items = sortEvents(data?.items ?? [], sort);
  // Текст в поле поиска до Enter: кнопка «Найти» применяет его вместе с периодом
  const searchDraft = useRef(filters.text ?? "");

  const handleFiltersChange = (nextFilters: EventFilterParams) => {
    // Те же фильтры на первой странице дают тот же ключ запроса — повторное «Найти» перезапрашивает явно
    if (page === 1 && sameFilterParams(nextFilters, filters)) {
      refetch();
      return;
    }
    setFilters(nextFilters);
    setPage(1);
  };

  const toggleSort = (key: SortKey) => {
    setSort((current) =>
      current?.key === key && current.direction === "desc"
        ? { key, direction: "asc" }
        : { key, direction: "desc" },
    );
  };

  return (
    <section className={pageStackClass}>
      <PageHeader title="Raw data" description="Сырые события, поступающие от источников" />

      <EventsFilter
        filters={filters}
        onChange={handleFiltersChange}
        onSearchDraftChange={(text) => {
          searchDraft.current = text;
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodBadge from={filters.from_time} to={filters.to_time} />
        <DateRangeFilter
          from={filters.from_time}
          to={filters.to_time}
          onSubmit={({ from_time, to_time }) => {
            const text = searchDraft.current.trim();
            const next: EventFilterParams = { ...filters, from_time, to_time, text };
            if (!from_time) delete next.from_time;
            if (!to_time) delete next.to_time;
            if (!text) delete next.text;
            handleFiltersChange(next);
          }}
        />
      </div>

      {error ? (
        <div className="space-y-3 rounded-2xl border border-line bg-white py-16 text-center">
          <p className="font-semibold text-ink">Не удалось загрузить события</p>
          <Button variant="outline" onClick={() => refetch()}>
            Повторить попытку
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] table-fixed text-left">
              <thead className="border-b border-line-muted bg-surface-muted">
                <tr>
                  <th className="w-10 py-3.5 pr-1.5 pl-4">
                    <span className="sr-only">Открыть</span>
                  </th>
                  {columns.map((column) => {
                    const isSorted = sort?.key === column.key;
                    return (
                      <th
                        key={column.key}
                        className={cn(
                          "px-3 py-3.5",
                          column.width,
                          column.key === "organization" && "pr-4",
                        )}
                        aria-sort={
                          isSorted
                            ? sort.direction === "asc"
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                      >
                        <button
                          type="button"
                          onClick={() => toggleSort(column.key)}
                          className="flex max-w-full items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap text-ink"
                        >
                          <span className="truncate">{column.label}</span>
                          <ChevronDown
                            className={cn(
                              "size-3.5 transition-transform",
                              isSorted ? "text-brand-light" : "text-ink-muted",
                              isSorted && sort.direction === "asc" && "rotate-180",
                            )}
                          />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-line-muted">
                {isPending ? (
                  Array.from({ length: size }).map((_, rowIndex) => (
                    <tr key={rowIndex} className="animate-pulse">
                      {Array.from({ length: columns.length + 1 }).map((__, cellIndex) => (
                        <td className="px-4 py-4" key={cellIndex}>
                          <div className="h-4 w-20 rounded bg-line-muted" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length + 1}
                      className="px-4 py-14 text-center text-sm text-ink-muted"
                    >
                      <FileSearch className="mx-auto mb-2 h-8 w-8 text-line" />
                      События не найдены
                    </td>
                  </tr>
                ) : (
                  items.map((event, index) => {
                    const ref = getEventRef(event);
                    const href = ref ? routes.event(ref.index, ref.id) : null;
                    return (
                      <tr
                        key={ref ? `${ref.index}/${ref.id}` : index}
                        className="transition-colors hover:bg-surface-muted"
                      >
                        <td className="py-3 pr-1.5 pl-4">
                          {href && (
                            <Link
                              href={href}
                              aria-label={`Открыть событие ${event.id ?? ref?.id ?? ""}`}
                              className="flex justify-center text-[#595555] hover:text-brand-light"
                            >
                              <ChevronRight className="size-[18px]" />
                            </Link>
                          )}
                        </td>
                        {columns.map((column) => {
                          const value = column.getValue(event);
                          const text = column.key === "time" ? formatDate(value) : (value ?? "—");
                          return (
                            <td
                              key={column.key}
                              title={value ? text : undefined}
                              className={cn(
                                cellClass,
                                "truncate",
                                column.key === "organization" && "pr-4",
                              )}
                            >
                              {text}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <PaginationControl
            page={page}
            limit={size}
            total={data?.total ?? 0}
            onPageChange={setPage}
            onLimitChange={(nextSize) => {
              setSize(nextSize);
              setPage(1);
            }}
            pageSizeOptions={[15, 30, 50, 100]}
            isLoading={isFetching}
            itemsLabel="событий"
            className="bg-surface-muted px-4 py-3"
          />
        </div>
      )}
    </section>
  );
}
