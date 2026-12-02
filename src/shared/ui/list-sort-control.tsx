"use client";

import { ArrowDownWideNarrow, ArrowUpDown, ArrowUpNarrowWide } from "lucide-react";
import type { ListSortBy, ListSortParams } from "@/shared/api";
import { SelectPill } from "./select-pill";

const SORT_BY_LABELS: Record<ListSortBy, string> = {
  created_at: "Дата создания",
  name: "Имя",
};

// Направление по умолчанию при выборе поля: даты — сначала новые, имена — от А до Я
const DEFAULT_ORDER: Record<ListSortBy, ListSortParams["sort_order"]> = {
  created_at: "desc",
  name: "asc",
};

const directionTitle = ({ sort_by, sort_order }: ListSortParams) =>
  sort_by === "created_at"
    ? sort_order === "desc"
      ? "Сначала новые"
      : "Сначала старые"
    : sort_order === "asc"
      ? "От А до Я"
      : "От Я до А";

/** «Сортировать по: Дата создания / Имя» и переключатель направления — сортировка списка на backend */
export function ListSortControl({
  value,
  onChange,
}: {
  value: ListSortParams;
  onChange: (value: ListSortParams) => void;
}) {
  const DirectionIcon = value.sort_order === "desc" ? ArrowDownWideNarrow : ArrowUpNarrowWide;
  const title = directionTitle(value);
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <SelectPill
        label="Сортировать по"
        ariaLabel="Сортировать по"
        icon={<ArrowUpDown aria-hidden className="size-4 text-ink-muted" />}
        value={value.sort_by}
        display={SORT_BY_LABELS[value.sort_by]}
        onChange={(sortBy) =>
          onChange({ sort_by: sortBy as ListSortBy, sort_order: DEFAULT_ORDER[sortBy as ListSortBy] })
        }
      >
        {(Object.keys(SORT_BY_LABELS) as ListSortBy[]).map((sortBy) => (
          <option key={sortBy} value={sortBy}>
            {SORT_BY_LABELS[sortBy]}
          </option>
        ))}
      </SelectPill>
      <button
        type="button"
        onClick={() =>
          onChange({ ...value, sort_order: value.sort_order === "asc" ? "desc" : "asc" })
        }
        aria-label={`Направление сортировки: ${title}`}
        title={title}
        className="flex size-11 items-center justify-center rounded-xl border border-line bg-white text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
      >
        <DirectionIcon className="size-4" />
      </button>
    </div>
  );
}
