import { isWazuhAgentStatus } from "../config/status";
import type { WazuhAgentStatus } from "../model/types";

/**
 * Статус в реестре строчными («active»), в карточке — в формате Wazuh («Active», «Never connected»).
 * Приводим к значению реестра; незнакомый статус — null
 */
export function normalizeWazuhAgentStatus(status: string | null | undefined): WazuhAgentStatus | null {
  if (!status) return null;
  const value = status.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return isWazuhAgentStatus(value) ? value : null;
}

export interface WazuhAgentOs {
  platform: string | null;
  hostname: string | null;
  kernel: string | null;
  build: string | null;
  architecture: string | null;
  /** Исходная строка Wazuh */
  raw: string;
}

/** os из карточки — строка Wazuh через «|»: «Linux |irp |5.15.0-198-generic |#208-Ubuntu SMP … |x86_64» */
export function parseWazuhAgentOs(os: string | null | undefined): WazuhAgentOs | null {
  if (!os?.trim()) return null;
  const parts = os.split("|").map((part) => part.trim() || null);
  if (parts.length < 2) {
    return { platform: os.trim(), hostname: null, kernel: null, build: null, architecture: null, raw: os };
  }
  const [platform = null, hostname = null, kernel = null, build = null, architecture = null] = parts;
  return { platform, hostname, kernel, build, architecture, raw: os };
}

/** ISO-дата → «02.12.2026 13:35:27»; null — нет даты или она не разбирается */
export function formatWazuhDateTime(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
