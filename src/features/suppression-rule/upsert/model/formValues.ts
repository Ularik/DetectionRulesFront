import type {
  SuppressionActionRequestSchema,
  SuppressionMatchSchema,
  SuppressionRuleCreateType,
  SuppressionRuleType,
  SuppressionRuleUpdateType,
} from "@/entities/suppression-rule";

/** Значения формы: необязательные поля — пустые строки, числа редактируются строками */
export interface SuppressionRuleFormValues {
  enabled: boolean;
  description: string;
  reason: string;
  tags: string[];
  // match
  source_ip: string;
  destination_ip: string;
  dst_port: string;
  observer_host: string;
  attack_type: string;
  detection_rule_id: string;
  category: string;
  paths: string[];
  path_prefixes: string[];
  contains: string[];
  // action: в UI только «Подавить инцидент»; mode всегда suppress,
  // suppression_reason не редактируется — сохранённое значение отправляется обратно как есть
  suppressed: boolean;
  suppression_reason: string;
}

export const DESCRIPTION_MAX = 200;
export const REASON_MAX = 500;

export const suppressionRuleFormDefaults: SuppressionRuleFormValues = {
  enabled: true,
  description: "",
  reason: "",
  tags: [],
  source_ip: "",
  destination_ip: "",
  dst_port: "",
  observer_host: "",
  attack_type: "",
  detection_rule_id: "",
  category: "",
  paths: [],
  path_prefixes: [],
  contains: [],
  suppressed: true,
  suppression_reason: "",
};

export function suppressionRuleToFormValues(rule: SuppressionRuleType): SuppressionRuleFormValues {
  const { match, action } = rule;
  return {
    enabled: rule.enabled,
    description: rule.description,
    reason: rule.reason ?? "",
    tags: [...rule.tags],
    source_ip: match.source_ip ?? "",
    destination_ip: match.destination_ip ?? "",
    dst_port: match.dst_port === null ? "" : String(match.dst_port),
    observer_host: match.observer_host ?? "",
    attack_type: match.attack_type ?? "",
    detection_rule_id: match.detection_rule_id ?? "",
    category: match.category ?? "",
    paths: [...match.paths],
    path_prefixes: [...match.path_prefixes],
    contains: [...match.contains],
    suppressed: action.suppressed,
    suppression_reason: action.suppression_reason ?? "",
  };
}

/** Копия для «Копировать»: id выдаёт backend, копия создаётся отключённой */
export const suppressionRuleToCopyValues = (rule: SuppressionRuleType): SuppressionRuleFormValues => ({
  ...suppressionRuleToFormValues(rule),
  enabled: false,
});

const text = (value: string) => value.trim() || null;

export function formValuesToMatch(values: SuppressionRuleFormValues): SuppressionMatchSchema {
  const port = values.dst_port.trim();
  return {
    source_ip: text(values.source_ip),
    destination_ip: text(values.destination_ip),
    dst_port: port ? Number(port) : null,
    observer_host: text(values.observer_host),
    attack_type: text(values.attack_type),
    detection_rule_id: text(values.detection_rule_id),
    category: text(values.category),
    paths: values.paths,
    path_prefixes: values.path_prefixes,
    contains: values.contains,
  };
}

const formValuesToAction = (values: SuppressionRuleFormValues): SuppressionActionRequestSchema => ({
  mode: "suppress",
  suppressed: values.suppressed,
  suppression_reason: text(values.suppression_reason),
});

/** Тело POST и правило для /test */
export function formValuesToCreatePayload(values: SuppressionRuleFormValues): SuppressionRuleCreateType {
  return {
    enabled: values.enabled,
    description: values.description.trim(),
    reason: text(values.reason),
    match: formValuesToMatch(values),
    action: formValuesToAction(values),
    tags: values.tags,
  };
}

/** Тело PUT: правило целиком, action — объект как в POST; enabled — через PATCH /status */
export function formValuesToUpdatePayload(values: SuppressionRuleFormValues): SuppressionRuleUpdateType {
  return {
    description: values.description.trim(),
    reason: text(values.reason),
    match: formValuesToMatch(values),
    action: formValuesToAction(values),
    tags: values.tags,
  };
}
