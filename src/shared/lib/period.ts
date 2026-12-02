// Период «с — по» для фильтров списков (инциденты, raw data)

const pad = (part: number) => String(part).padStart(2, "0");

/** Время по умолчанию, если пользователь указал только дату */
export const DEFAULT_PERIOD_TIME = { start: "00:00", end: "23:59" } as const;

// "2024-09-01" + "13:45" → ISO по местному времени; без времени — граница суток.
// Конец периода включает всю указанную минуту (13:45:59.999).
export function dateTimeInputToIso(date: string, time: string, edge: "start" | "end") {
  if (!date) return undefined;
  const clock = time || DEFAULT_PERIOD_TIME[edge];
  const result = new Date(`${date}T${clock}${edge === "start" ? ":00" : ":59.999"}`);
  return Number.isNaN(result.getTime()) ? undefined : result.toISOString();
}

// ISO → { date: "2024-09-01", time: "13:45" } для <input type="date"> и <input type="time">
export function isoToDateTimeInput(value?: string) {
  if (!value) return { date: "", time: "" };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: "", time: "" };
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "…";
  return dateTimeFormatter.format(date).replace(",", "");
}

/** «01.09.2024 00:00 — 30.11.2026 23:59» */
export function formatPeriod(from?: string, to?: string) {
  if (!from && !to) return "За всё время";
  return `${from ? formatDateTime(from) : "…"} — ${to ? formatDateTime(to) : "сейчас"}`;
}

/** Одинаковые параметры фильтра без учёта порядка ключей — как при хешировании ключа запроса в React Query.
 * Нужна, чтобы повторное «Найти» с теми же фильтрами перезапрашивало данные явно */
export function sameFilterParams<T extends object>(left: T, right: T) {
  const leftKeys = Object.keys(left) as (keyof T)[];
  return (
    leftKeys.length === Object.keys(right).length &&
    leftKeys.every((key) => left[key] === right[key])
  );
}
