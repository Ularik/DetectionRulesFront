// GET /incidents/{inc_id}/artifacts — артефакты инцидента и связанные RAW-события.
// Схема: IncidentArtifactsResponseSchema в OpenAPI backend.
// incident_artifacts — нормализованные артефакты всего инцидента, от page/size не зависят;
// page/size пагинируют только items (RAW-события)

/**
 * Значение артефакта. В OpenAPI тип не задан (на практике — строка),
 * поэтому перед выводом приводим через formatIncidentValue
 */
export type IncidentArtifactValue = unknown;

/** Артефакт из нормализованных полей инцидента — относится ко всему инциденту */
export interface IncidentNormalizedArtifact {
  /** ip, host, user, process, file, payload, hash, … — набор не зафиксирован */
  type: string;
  /** Нормализованное поле инцидента: destination_ips, process_paths, sha256_hashes, payloads, … */
  field: string | null;
  value: IncidentArtifactValue;
}

/** @deprecated Артефакт одного RAW-события (`items[].artifacts`); используйте IncidentNormalizedArtifact */
export interface IncidentArtifact {
  type: string;
  value: IncidentArtifactValue;
  /** Поле RAW-события (data.command, syscheck.path, …) */
  field: string | null;
}

export interface IncidentArtifactEvent {
  event_id: string | null;
  timestamp: string | null;
  hostname: string | null;
  source_id: string | null;
  source_name: string | null;
  action: string | null;
  rule_id: string | null;
  rule_description: string | null;
  rule_level: number | null;
  mitre_ids: string[];
  /** @deprecated оставлено backend для совместимости — используйте incident_artifacts */
  artifacts: IncidentArtifact[];
  /** @deprecated */
  artifact_count: number;
  /** Исходный журнал без обрезки; у части источников отсутствует */
  full_log?: string | null;
  event_ref: { index: string; id: string } | null;
  raw_url: string | null;
}

export interface IncidentArtifactsResponse {
  incident_id: string;
  organization_id: string | null;
  incident_artifacts: IncidentNormalizedArtifact[];
  incident_artifact_count: number;
  items: IncidentArtifactEvent[];
  /** Общее число RAW-событий */
  total: number;
  page: number;
  size: number;
  returned: number;
  /** Ссылки на события, которые не удалось прочитать из Elastic */
  missing: unknown[];
  missing_count: number;
}

