// Схемы backend /supersession-rules (OpenAPI, сверено 2026-12-02)

/** Значения итоговых полей инцидента — приходят в результате POST /test */
export type SuppressionAction = "block" | "investigate" | "monitor" | "ignore";

export type SuppressionSeverity = "critical" | "high" | "medium" | "low" | "info";

export type SuppressionDecision = "malicious" | "suspicious" | "benign";

/** SuppressionMatchSchema — условия совпадения; нужно заполнить хотя бы одно поле */
export interface SuppressionMatchSchema {
  /** IP-адрес источника (точное совпадение) */
  source_ip: string | null;
  /** IP-адрес назначения (точное совпадение) */
  destination_ip: string | null;
  /** Порт назначения (1–65535), ищется среди target_ports инцидента */
  dst_port: number | null;
  /** Хост-наблюдатель (точное совпадение) */
  observer_host: string | null;
  /** Тип атаки (справочник /attack-types) */
  attack_type: string | null;
  /** ID правила обнаружения, ищется среди detection_rule_ids инцидента */
  detection_rule_id: string | null;
  /** Категория, ищется среди detection_categories инцидента */
  category: string | null;
  /** Точные пути внутри события */
  paths: string[];
  /** Префиксы путей внутри события */
  path_prefixes: string[];
  /** Подстроки в тексте события (без учёта регистра) */
  contains: string[];
}

/** SuppressionActionResponseSchema — действие в ответе: mode, suppressed, suppression_reason */
export interface SuppressionActionResponseSchema {
  /** Режим обработки; движок поддерживает только suppress */
  mode: string;
  /** true — инцидент подавляется */
  suppressed: boolean;
  suppression_reason: string | null;
}

/** SuppressionRuleSchema */
export interface SuppressionRuleType {
  suppression_id: string;
  enabled: boolean;
  /** Описание — в UI это «Название» */
  description: string;
  /** Причина создания правила — в UI «Описание / Причина» */
  reason: string | null;
  match: SuppressionMatchSchema;
  action: SuppressionActionResponseSchema;
  tags: string[];
  created_at: string | null;
  updated_at: string | null;
  created_by: string | null;
  updated_by: string | null;
}

/**
 * SuppressionActionSchema — действие в теле POST/PUT: только mode, suppressed, suppression_reason.
 * Прежние переопределения (attack_type, decision, severity, risk_score, action) движок отбрасывает
 */
export interface SuppressionActionRequestSchema {
  mode: "suppress";
  suppressed: boolean;
  suppression_reason: string | null;
}

/** SuppressionRequestPostSchema — тело POST и правило в /test */
export interface SuppressionRuleCreateType {
  enabled: boolean;
  description: string;
  reason: string | null;
  match: SuppressionMatchSchema;
  action: SuppressionActionRequestSchema;
  tags: string[];
}

/**
 * SuppressionRuleUpdateSchema — тело PUT: правило целиком, action — объект как в POST.
 * Плоские decision/risk_score/suppressed/suppression_reason — старый формат, не используем; enabled — через PATCH /status
 */
export interface SuppressionRuleUpdateType {
  description: string;
  reason: string | null;
  match: SuppressionMatchSchema;
  action: SuppressionActionRequestSchema;
  tags: string[];
}

/** SuppressionRuleCreateUpdateResultSchema — ответ POST, PUT и PATCH /status */
export interface SuppressionRuleCreateUpdateResult {
  success: boolean;
  rule: SuppressionRuleType;
}

/** SuppressionRuleDeleteResponseSchema */
export interface SuppressionRuleDeleteResponse {
  success: boolean;
  suppression_id: string;
}

/**
 * IncidentTestSchema — инцидент для проверки. POST /generate-test отдаёт полный Incident движка (~90 полей,
 * включая events) — описаны основные, остальные передаются в POST /test как есть
 */
export interface SuppressionTestIncident {
  incident_id: string;
  organization_id?: string | null;
  attack_type?: string;
  scenario_type?: string | null;
  source_ip?: string | null;
  source_ips?: (string | null)[];
  /** Учётные записи источника (поля source_user в Incident нет) */
  source_users?: (string | null)[];
  source_hosts?: string[];
  target_users?: string[];
  destination_ip?: string | null;
  destination_ips?: string[];
  destination_host?: string | null;
  destination_hosts?: string[];
  observer_host?: string | null;
  target_ports?: unknown[];
  request_uris?: string[];
  detection_rule_ids?: string[];
  detection_categories?: string[];
  severity?: string;
  risk_score?: number;
  start_time?: string | null;
  end_time?: string | null;
  [field: string]: unknown;
}

/** SuppressionGeneratedTestResponseSchema — POST /supersession-rules/generate-test (шаг 1 теста) */
export interface SuppressionGenerateTestResponse {
  /** Синтетический инцидент под условия match — передаётся целиком в POST /test */
  incident: SuppressionTestIncident;
  /** Срабатывает ли правило на сгенерированном инциденте */
  matched: boolean;
  synthetic: boolean;
}

/** SuppressionRuleTestSchema — POST /supersession-rules/test (шаг 2): incident — полный объект из /generate-test */
export interface SuppressionRuleTestRequest {
  rule: SuppressionRuleCreateType;
  incident: SuppressionTestIncident;
}

/** SuppressionTestResultSchema — итоговые значения Incident после применения правила (все поля обязательны) */
export interface SuppressionTestResult {
  severity: string;
  decision: string;
  risk_score: number;
  action: string;
  suppressed: boolean;
}

/** SuppressionRuleTestResponseSchema; если не сработало — mode, reason и result равны null */
export interface SuppressionRuleTestResponse {
  matched: boolean;
  mode?: string | null;
  reason?: string | null;
  result?: SuppressionTestResult | null;
}

/** MatchFieldSchema — метаданные поля match (GET /supersession-rules/suppression-match-fields) */
export interface MatchFieldType {
  field: keyof SuppressionMatchSchema;
  label: string;
  description: string;
  type: "ip" | "integer" | "string" | "enum" | (string & {});
  ui_control: "input" | "number" | "select" | "multi_input" | (string & {});
  multiple: boolean;
  value_source: "manual" | "reference" | (string & {});
  min: number | null;
  max: number | null;
  reference: string | null;
  reference_description: string | null;
  match_mode: "exact" | "prefix" | "contains" | null;
  example: unknown;
}

export interface MatchFieldResponseType {
  items: MatchFieldType[];
  count: number;
  frontend_rules: Record<string, string>;
}
