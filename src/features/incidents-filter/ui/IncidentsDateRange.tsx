"use client";

import { DateRangeFilter } from "@/shared/ui/filter-bar";
import type { IncidentFilterParams } from "../model/filters";

type Props = {
  filters: IncidentFilterParams;
  onChange: (filters: IncidentFilterParams) => void;
  /** Текст из поля поиска, ещё не применённый по Enter: «Найти» применяет его вместе с периодом */
  getSearchText?: () => string;
};

// Период «с — по» и кнопка «Найти» (применяет и текст поиска)
export function IncidentsDateRange({ filters, onChange, getSearchText }: Props) {
  return (
    <DateRangeFilter
      from={filters.from_time}
      to={filters.to_time}
      onSubmit={({ from_time, to_time }) => {
        const text = (getSearchText?.() ?? filters.text ?? "").trim();
        const next: IncidentFilterParams = { ...filters, from_time, to_time, text };
        if (!from_time) delete next.from_time;
        if (!to_time) delete next.to_time;
        if (!text) delete next.text;
        onChange(next);
      }}
    />
  );
}
