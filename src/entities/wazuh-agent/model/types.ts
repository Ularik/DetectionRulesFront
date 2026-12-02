// Схемы backend GET /wazuh-agents/ (OpenAPI, сверено 2026-12-02)

/** Подключение к Wazuh Manager */
export type WazuhAgentStatus = "active" | "disconnected" | "never_connected";

/** Активность по событиям: active — есть индексированные события за последние 24 часа */
export type WazuhAgentActivity = "active" | "inactive";

export type WazuhAgentSortBy =
  | "agent_id"
  | "agent_name"
  | "status"
  | "organization_id"
  | "registered_at"
  | "last_keepalive"
  | "events_24h";

/** WazuhAgentSchema */
export interface WazuhAgentType {
  /** ID агента в Wazuh, например «002» */
  agent_id: string;
  agent_name: string;
  /** IP агента; Wazuh может отдавать «any» — это не адрес компьютера, выводится как есть */
  ip: string | null;
  /** active | disconnected | never_connected; незнакомые значения выводятся как есть */
  status: WazuhAgentStatus | (string & {});
  /** null — агент не привязан к организации */
  organization_id: string | null;
  registered_at: string | null;
  /** Последний keepalive */
  last_keepalive: string | null;
  /** Событий от агента за 24 часа */
  events_24h: number;
}

/** WazuhAgentsStatsSchema — счётчики по статусам; учитывают только фильтр organization_id */
export interface WazuhAgentsStats {
  total: number;
  active: number;
  disconnected: number;
  never_connected: number;
}

/** WazuhAgentsResponseSchema; total — число агентов после всех фильтров */
export interface WazuhAgentsResponse {
  items: WazuhAgentType[];
  total: number;
  stats: WazuhAgentsStats;
}

/** Query-параметры GET /wazuh-agents/; фильтры работают совместно */
export interface WazuhAgentsParams {
  organization_id?: string;
  status?: WazuhAgentStatus;
  activity?: WazuhAgentActivity;
  sort_by: WazuhAgentSortBy;
  sort_order: "asc" | "desc";
}

/**
 * WazuhAgentDetailSchema — GET /wazuh-agents/{agent_id}.
 * status здесь в формате Wazuh с заглавной буквы («Active», «Disconnected»), в реестре — строчными
 */
export interface WazuhAgentDetailType {
  agent_id: string;
  agent_name: string;
  /** Wazuh может отдавать «any» — выводится как есть */
  ip: string | null;
  status: string | null;
  /** ОС строкой Wazuh через «|»: платформа | хост | ядро | сборка | архитектура */
  os: string | null;
  /** Версия агента, например «Wazuh v4.14.4» */
  version: string | null;
  last_keepalive: string | null;
  /** Не ISO, а строка Wazuh вида «Wed Dec  2 13:35:27 2026» — показывается как текст */
  syscheck_last_started: string | null;
  syscheck_last_ended: string | null;
}

/** WazuhAgentActivitySchema — GET /wazuh-agents/{agent_id}/activity */
export interface WazuhAgentActivityType {
  agent_id: string;
  agent_name: string;
  /** Период подсчёта, часов (сейчас 24) */
  period_hours: number;
  from_time: string;
  to_time: string;
  /** Событий агента в индексе за период */
  indexed_events: number;
  alerts_24h: number;
  /** Инцидентов, связанных с хостом агента */
  host_related_incidents: number;
  /** null — событий за период нет */
  last_event_at: string | null;
}
