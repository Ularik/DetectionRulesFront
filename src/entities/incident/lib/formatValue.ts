// Приводит нетипизированное значение из ответа backend (array<any>, value без типа) к строке для вывода
export function formatIncidentValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
