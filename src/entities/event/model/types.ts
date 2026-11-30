export interface WazuhAgent {
  ip?: string | null;
  id?: string | null;
  name?: string | null;
  version?: string | null;
  ephemeral_id?: string | null;
  type?: string | null;
}

export interface WazuhDecoder {
  name?: string | null;
  parent?: string | null;
  /** Комментарий декодера, например «First time user executed the sudo command» */
  ftscomment?: string | null;
}

// Сработавшее правило Wazuh (в OpenAPI WazuhEventSchema не описано — поля сняты с ответа backend)
export interface WazuhRuleMitre {
  id?: string[] | null;
  tactic?: string[] | null;
  technique?: string[] | null;
}

export interface WazuhRule {
  id?: string | null;
  level?: number | null;
  description?: string | null;
  groups?: string[] | null;
  firedtimes?: number | null;
  mail?: boolean | null;
  mitre?: WazuhRuleMitre | null;
  pci_dss?: string[] | null;
  gdpr?: string[] | null;
  hipaa?: string[] | null;
  nist_800_53?: string[] | null;
  gpg13?: string[] | null;
  tsc?: string[] | null;
}

// Поля, которые декодер Wazuh извлёк из журнала (набор зависит от декодера)
export interface WazuhEventData {
  srcip?: string | null;
  dstip?: string | null;
  srcport?: string | number | null;
  dstport?: string | number | null;
  protocol?: string | null;
  srcuser?: string | null;
  dstuser?: string | null;
  [key: string]: unknown;
}

export interface EcsEndpoint {
  ip?: string | null;
  port?: string | number | null;
}

// Источник данных, к которому backend привязал событие
export interface EventSourceContext {
  source_id?: string | null;
  source_type?: string | null;
  source_name?: string | null;
  organization_id?: string | null;
}

export interface EventRef {
  index?: string | null;
  id?: string | null;
}

export interface WazuhEcs {
  version?: string | null;
}

export interface WazuhOs {
  codename?: string | null;
  type?: string | null;
  platform?: string | null;
  version?: string | null;
  family?: string | null;
  name?: string | null;
  kernel?: string | null;
}

export interface WazuhHost {
  os?: WazuhOs | null;
  id?: string | null;
  containerized?: boolean | null;
  name?: string | null;
  ip: string[];
  mac: string[];
  hostname?: string | null;
  architecture?: string | null;
}

export interface WazuhLogFile {
  path?: string | null;
  device_id?: string | null;
  inode?: number | null;
}

export interface WazuhLog {
  offset?: number | null;
  file?: WazuhLogFile | null;
}

export interface WazuhManager {
  name?: string | null;
}

export interface WazuhPredecoder {
  program_name?: string | null;
  timestamp?: string | null;
  hostname?: string | null;
}

export interface WazuhInput {
  type?: string | null;
}

export interface WazuhEvent {
  "@timestamp"?: string | null;
  timestamp?: string | null;

  agent?: WazuhAgent | null;
  decoder?: WazuhDecoder | null;
  ecs?: WazuhEcs | null;
  host?: WazuhHost | null;
  log?: WazuhLog | null;

  location?: string | null;
  manager?: WazuhManager | null;

  full_log?: string | null;
  id?: string | null;

  predecoder?: WazuhPredecoder | null;
  input?: WazuhInput | null;

  rule?: WazuhRule | null;
  data?: WazuhEventData | null;
  source?: EcsEndpoint | null;
  destination?: EcsEndpoint | null;
  source_context?: EventSourceContext | null;
  event_ref?: EventRef | null;
  links?: { detail?: string | null } | null;

  _elastic_index?: string | null;
  _elastic_id?: string | null;
}

export interface WazuhEventApiResponse {
  items: WazuhEvent[];
  total: number;
  page: number;
  size: number;
}

export interface RawEventsQueryParamsSchema {
  from_time?: string | Date;
  to_time?: string | Date;
  source_ip?: string;
  destination_ip?: string;
  host?: string;
  user?: string;
  agent_name?: string;
  agent_ip?: string;
  location?: string;
  decoder?: string;
  program_name?: string;
  rule_id?: string;
  text?: string;
  page?: number;
  size?: number;
}