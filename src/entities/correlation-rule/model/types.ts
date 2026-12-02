// Типы по схемам OpenAPI backend (/correlation-rules): CorrelationRuleESSchema,
// CorrelationRuleRequestCreateUpdateSchema, CorrelationRuleTestSchema и др.

export type CorrelationSeverity = "info" | "low" | "medium" | "high" | "critical";

/** CorrelationRuleESSchema — правило в ответах GET/PUT/PATCH */
export interface CorrelationRuleType {
  correlation_id: string;
  /** Отображаемое название правила (не correlation_id); у старых правил может отсутствовать */
  name?: string | null;
  enabled: boolean;
  /** Из формы не задаётся (с 2026-12-01 убран из CorrelationRuleRequestCreateUpdateSchema) — у новых правил null */
  scenario_type?: string | null;
  description: string | null;
  /** Максимальное окно между инцидентами, секунды */
  window_seconds: number;
  /** Цепочка типов атак/категорий, которые должны связаться */
  sequence: string[];
  /** Поля, по которым инциденты считаются связанными */
  group_by: string[];
  min_unique_categories: number | null;
  severity: CorrelationSeverity | null;
  confidence: number;
  recommendations: string[];
  tags: string[];
  /** Техники MITRE ATT&CK (из GET /mitre/mitre) — классификация результата (добавляются к Scenario),
   * не условие корреляции; в старых правилах поля может не быть */
  mitre_ids?: string[];
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
}

/** CorrelationRuleRequestCreateUpdateSchema — тело POST/PUT; description, severity, confidence обязательны,
 * sequence и group_by — непустые. scenario_type не передаётся */
export interface CorrelationRuleRequestCreateUpdateType {
  /** Необязательное отображаемое название, до 200 символов */
  name: string | null;
  enabled: boolean;
  description: string;
  window_seconds: number;
  sequence: string[];
  group_by: string[];
  min_unique_categories: number | null;
  severity: CorrelationSeverity;
  confidence: number;
  recommendations: string[];
  tags: string[];
  /** Необязательно; значения — из GET /mitre/mitre, отозванные/устаревшие backend отклоняет */
  mitre_ids: string[];
}

/** CorrelationRuleTestRuleSchema — правило в POST /correlation-rules/test: здесь scenario_type пока обязателен (1–100 символов) */
export interface CorrelationRuleTestRule extends CorrelationRuleRequestCreateUpdateType {
  scenario_type: string;
}

/** CorrelationRuleStatusSchema — PATCH /correlation-rules/{id}/status */
export interface CorrelationRuleStatusType {
  enabled: boolean;
}

/** CorrelationRuleDeleteResponseSchema */
export interface CorrelationRuleDeleteResponse {
  correlation_id: string;
  deleted: boolean;
}

/** SequenceItemSchema — GET /attack-types/sequence */
export interface SequenceValueType {
  value: string;
  label: string;
}

/** ScenarioTypesResponseSchema — GET /correlation-rules/scenario-types, справочник поля scenario_type */
export interface ScenarioTypesResponse {
  items: SequenceValueType[];
  count: number | null;
}

/** ScenarioTypeCreateSchema — тело POST /correlation-rules/scenario-types */
export interface ScenarioTypeCreate {
  value: string;
  label: string;
  description?: string;
}

/** ScenarioTypeCreateResponseSchema — ответ POST /correlation-rules/scenario-types (201) */
export interface ScenarioTypeCreateResponse {
  success: boolean;
  scenario_type: ScenarioTypeCreate;
}

/** ScenarioTypeUpdateSchema — PUT /correlation-rules/scenario-types/{value}: меняются только label и description */
export interface ScenarioTypeUpdate {
  label: string;
  description?: string;
}

/** ScenarioTypeDeleteResponseSchema */
export interface ScenarioTypeDeleteResponse {
  success: boolean;
  deleted: string;
}

/** CorrelationGroupByFieldsSchema — элемент GET /correlation-rules/group-by-fields */
export interface CorrelationGroupByFieldsType {
  value: string;
  label: string;
  description: string;
}

/** GroupByResponseSchema */
export interface CorrelationGroupByResponse {
  items: CorrelationGroupByFieldsType[];
  count: number | null;
}

/** IncidentTestSchema: описаны основные поля, остальные поля инцидента backend принимает как есть */
export interface CorrelationTestIncident {
  incident_id: string;
  organization_id?: string | null;
  attack_type?: string;
  scenario_type?: string | null;
  source_ip?: string | null;
  destination_ip?: string | null;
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

/** CorrelationRuleTestSchema — POST /correlation-rules/test; rule — CorrelationRuleTestRuleSchema,
 * в нём scenario_type по-прежнему обязателен */
export interface CorrelationRuleTestRequest {
  rule: CorrelationRuleTestRule;
  incidents: CorrelationTestIncident[];
}

/** CorrelationRuleTestResponseSchema */
export interface CorrelationRuleTestResponse {
  matched: boolean;
  scenario_type: string | null;
  severity: string | null;
  confidence: number | null;
  recommendations: string[];
}

/** CorrelationFolderSchema — папка правил корреляции, привязана к одной тактике MITRE */
export interface CorrelationFolder {
  folder_id: string;
  name: string;
  /** value из GET /mitre/tactics */
  mitre_tactic: string;
}

/** CorrelationFolderListResponseSchema — GET /correlation-folders/ */
export interface CorrelationFolderListResponse {
  items: CorrelationFolder[];
  count: number;
}

/** CorrelationFolderCreateSchema — тело POST/PUT /correlation-folders (название уникально внутри тактики, иначе 409) */
export interface CorrelationFolderCreate {
  name: string;
  mitre_tactic: string;
}

/** CorrelationFolderResponseSchema */
export interface CorrelationFolderResponse {
  success: boolean;
  folder: CorrelationFolder;
}

/** CorrelationFolderDeleteResponseSchema */
export interface CorrelationFolderDeleteResponse {
  success: boolean;
  deleted: string;
}

/** CorrelationFolderAssignmentItemSchema */
export interface CorrelationFolderAssignment {
  correlation_id: string;
  folder_id: string | null;
}

/** CorrelationFolderAssignmentsResponseSchema — GET /correlation-folders/assignments (только правила в папках) */
export interface CorrelationFolderAssignmentsResponse {
  items: CorrelationFolderAssignment[];
  count: number;
}

/** CorrelationFolderAssignResponseSchema — PUT /correlation-folders/rules/{correlation_id} */
export interface CorrelationFolderAssignResponse {
  correlation_id: string;
  folder_id: string | null;
  success: boolean;
}
