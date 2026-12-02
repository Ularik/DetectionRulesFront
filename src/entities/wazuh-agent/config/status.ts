import type { WazuhAgentActivity, WazuhAgentSortBy, WazuhAgentStatus } from "../model/types";

export const WAZUH_AGENT_STATUSES: WazuhAgentStatus[] = ["active", "disconnected", "never_connected"];

export const WAZUH_AGENT_STATUS_LABELS: Record<WazuhAgentStatus, string> = {
  active: "Active",
  disconnected: "Disconnected",
  never_connected: "Never connected",
};

/** Active — зелёный, Disconnected — красный, Never connected — серый */
export const WAZUH_AGENT_STATUS_STYLES: Record<WazuhAgentStatus, { badge: string; dot: string }> = {
  active: { badge: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  disconnected: { badge: "border-red-200 bg-red-50 text-red-700", dot: "bg-red-500" },
  never_connected: { badge: "border-slate-200 bg-slate-100 text-slate-600", dot: "bg-slate-400" },
};

export const WAZUH_AGENT_ACTIVITY_LABELS: Record<WazuhAgentActivity, string> = {
  active: "Есть события за 24 ч",
  inactive: "Нет событий за 24 ч",
};

export const DEFAULT_WAZUH_AGENT_SORT: { sort_by: WazuhAgentSortBy; sort_order: "asc" | "desc" } = {
  sort_by: "agent_name",
  sort_order: "asc",
};

export const isWazuhAgentStatus = (value: string): value is WazuhAgentStatus =>
  (WAZUH_AGENT_STATUSES as string[]).includes(value);
