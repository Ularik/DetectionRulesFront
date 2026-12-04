export type ANALYST_STATUS =
  | "new"
  | "in_review"
  | "confirmed"
  | "false_positive"
  | "closed";

export interface IncidentParams {
  page: number;
  size: number;
  organization_id?: string;
  from_time?: string;
  to_time?: string;
  source_ip?: string;
  destination_ip?: string;
  host?: string;
  user?: string;
  attack_type?: string;
  severity?: string;
  analyst_status?: ANALYST_STATUS;
  decision?: string;
  action?: string;
  priority?: number;
  suppressed?: boolean;
  mitre_id?: string;
  campaign_id?: string;
  incident_id?: string;
  risk_score_min?: number;
  risk_score_max?: number;
  detection_category?: string;
  source_id?: string;
  text?: string;
}

export interface IncidentLite {
  incident_id: string;
  start_time: string;
  end_time: string | null;
  severity: "low" | "medium" | "high" | "critical";
  risk_score: number;
  priority: number;
  analyst_status: ANALYST_STATUS;
  organization_id: string;
  attack_type: string;
  /** Наименования атак; в OpenAPI схемы списка пока не описано — может отсутствовать */
  attack_names?: string[];
  source_ip: string | null;
  source_user: string | null;
  observer_host: string | null;
  observer_ip?: string | null;
  destination_ip: string | null;
  destination_host: string | null;
  decision: "decision " | "malicious";
  action: "monitor" | "block" | "investigate";
  suppressed: boolean;
  event_count: number;
  scenario_count: number;
  raw_event_count: number;
  ioc_match_count: number;
}

export interface IncidentLiteForScenario {
  incident_id: string;
  start_time: string | Date;
  end_time: string | Date;
  severity: string;
  risk_score: number;
  priority: number;
  attack_type: string;
  source_ip?: string | null;
  source_user?: string | null;
  observer_host?: string | null;
  destination_ip?: string | null;
  destination_host?: string | null;
  decision: string;
  action: string;
  organization_id?: string | null;
  event_count: number;
}

export interface IncidentApiResponse {
  items: IncidentLite[];
  total: number;
  page: number;
  size: number;
}

// ==========================================
// Вложенные структуры и служебные типы
// ==========================================

export interface ElasticEventRef {
  index: string;
  id: string;
}

// Схема ответа GET /incidents/{id}: IncidentSchema в OpenAPI backend.
// score_breakdown — один из вариантов расчёта; набор полей зависит от того, чем движок оценил инцидент

export interface ScoreBreakdownBase {
  /** Базовая оценка */
  base: number;
  /** Итоговая оценка */
  final: number;
}

/** Оценка по технике MITRE ATT&CK */
export interface ScoreBreakdownMitre extends ScoreBreakdownBase {
  mitre: string;
  technique: string;
  /** Надбавка за обращение к чувствительному файлу */
  sensitive_file?: number | null;
}

/** Оценка по объёму событий за окно времени */
export interface ScoreBreakdownVolume extends ScoreBreakdownBase {
  technique?: string | null;
  /** Надбавка за объём событий */
  volume: number;
  timestamped_events: number;
  window_seconds: number;
  max_events_60s: number;
}

/** Оценка по сработавшим правилам обнаружения */
export interface ScoreBreakdownDetectionRule extends ScoreBreakdownBase {
  source: string;
  severity_hint?: string | null;
  detection_confidences: number[];
}

/** Поведенческая оценка по типу атаки и тактикам MITRE */
export interface ScoreBreakdownBehavior extends ScoreBreakdownBase {
  source?: string | null;
  attack_type: string;
  tactics: string[];
  behavior_signals?: unknown[];
  tactic_weight?: number | null;
  behavior_weight?: number | null;
  frequency?: number | null;
  multiple_tactics?: number | null;
  success?: number | null;
}

/** Неизвестный (новый у движка) формат: поля отдаются как есть */
export interface ScoreBreakdownOther {
  base?: number | null;
  final?: number | null;
  [key: string]: unknown;
}

export type ScoreBreakdown =
  | ScoreBreakdownMitre
  | ScoreBreakdownVolume
  | ScoreBreakdownDetectionRule
  | ScoreBreakdownBehavior
  | ScoreBreakdownOther;

export interface MitreInfo {
  ids: string[];
  tactics: string[];
  techniques?: string[];
}

export interface IncidentLinks {
  raw_events: string;
  case?: string | null;
  scenario?: string | null;
}

/**
 * Краткая карточка сценария в related_scenarios.
 * В OpenAPI элементы не типизированы (array<any>) — поля сняты с реального ответа
 */
export interface RelatedScenario {
  scenario_id: string;
  scenario_type: string;
  severity: string;
  scenario_score: number;
  /** Системный статус движка: open / stale / closed */
  status: string;
  engine_status: string;
  analyst_status: string;
  incident_count: number;
  summary: string;
}

// ==========================================
// Основной объект Incident
// ==========================================

export interface Incident {
  // Метаданные и временные метки
  "@timestamp": string; // ISO 8601 string
  incident_id: string;
  organization_id: string | null;
  start_time: string | null;
  end_time: string | null;
  duration_seconds: number | null;

  // Классификация и риск
  attack_type: string | null;
  mitre_ids: string[];
  tactics: string[];
  kill_chain: string | null;
  attack_id: string | null;
  campaign_id: string | null;
  scenario_ids: string[];
  risk_score: number | null;
  severity: string | null;
  decision: string | null;
  action: string | null;
  priority: number | null;
  score_breakdown: ScoreBreakdown | null;

  // Сетевые параметры и хосты
  source_ip: string | null;
  source_ips: string[];
  source_users: string[];
  source_hosts: string[];
  observer_host: string | null;
  observer_ip?: string | null;
  destination_ip: string | null;
  destination_ips: string[];
  destination_host: string | null;
  destination_hosts: string[];
  target_ports: number[];
  target_users: string[];

  // Обогащение по активам
  asset_id: string | null;
  asset_hostname: string | null;
  asset_type: string | null;
  asset_criticality: string | null;
  asset_tags: string[] | null;

  // Метрики и сессия
  event_count: number;
  micro_incidents: number | null;
  unique_sources: number | null;
  has_success: boolean | null;
  session_key: string | null;

  // Источники и логи
  elastic_event_refs: ElasticEventRef[];
  source_ids: string[] | null;
  log_source_types: string[];
  szi_sources: string[];
  product_names: string[];
  vendor_names: string[];

  // Payload и Web контекст (элементы payloads/payload_indicators в схеме не типизированы)
  payloads: unknown[];
  payload_type: string | null;
  payload_indicators: unknown[];
  request_uris: string[];
  urls: string[];
  http_methods: string[];
  http_statuses: number[];
  user_agents: string[];

  // Детекция и правила
  event_actions: string[];
  signatures: string[];
  signature_ids: string[];
  attack_names: string[];
  detection_rule_ids: string[];
  detection_rule_descriptions: string[];
  detection_categories: string[];
  detection_confidences: number[];
  severity_hints: string[];
  scenario_type: string | null;
  recommendations: string[];

  // Windows / EDR / Системный контекст
  event_codes: number[];
  winlog_channels: string[];
  computer_names: string[];
  process_names: string[];
  process_paths: string[];
  process_command_lines: string[];
  parent_process_names: string[];
  parent_process_paths: string[];
  parent_process_command_lines: string[];
  file_paths: string[];
  registry_keys: string[];
  service_names: string[];
  task_names: string[];

  // Подавление (Suppression)
  suppressed: boolean;
  suppression_mode: string | null;
  suppression_rule: string | null;
  suppression_reason: string | null;

  // Аналитика и объяснения
  explanation: string[];
  ai_analysis: string | null;
  /** Произвольные доп. данные движка (например, discovery_max_events_60s) */
  extra: Record<string, unknown>;

  // Служебные поля Elastic / Аналитика
  _elastic_index: string;
  _elastic_id: string;
  analyst_status: ANALYST_STATUS | null;
}

// ==========================================
// Корневой ответ API (IncidentSchema)
// ==========================================

export interface IncidentSchema {
  incident: Incident | null;
  scenario_ids: string[];
  related_scenarios: RelatedScenario[];
  raw_event_count: number;
  ioc_match_count: number;
  ioc_matches: string[];
  mitre: MitreInfo;
  links: IncidentLinks;
}



export interface DailyIncidentCountParams {
  from_time?: string;
  to_time?: string;
}

export interface DailyIncidentCount {
  date: string;
  count: number;
}
