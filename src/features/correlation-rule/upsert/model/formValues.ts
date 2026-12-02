import {
  splitWindow,
  windowToSeconds,
  type CorrelationRuleRequestCreateUpdateType,
  type CorrelationRuleTestRule,
  type CorrelationRuleType,
  type CorrelationSeverity,
  type WindowUnit,
} from "@/entities/correlation-rule";

/** Значения формы: окно — число + единица, числа редактируются строками */
export interface CorrelationRuleFormValues {
  name: string;
  enabled: boolean;
  description: string;
  window_amount: string;
  window_unit: WindowUnit;
  sequence: string[];
  group_by: string[];
  min_unique_categories: string;
  severity: CorrelationSeverity;
  confidence: string;
  recommendations: string;
  tags: string[];
  mitre_ids: string[];
}

export const NAME_MAX = 200;
export const DESCRIPTION_MAX = 500;

export const correlationRuleFormDefaults: CorrelationRuleFormValues = {
  name: "",
  enabled: true,
  description: "",
  window_amount: "10",
  window_unit: "minutes",
  sequence: [],
  group_by: ["source_ip"],
  min_unique_categories: "",
  severity: "high",
  confidence: "80",
  recommendations: "",
  tags: [],
  mitre_ids: [],
};

export function correlationRuleToFormValues(rule: CorrelationRuleType): CorrelationRuleFormValues {
  const { amount, unit } = splitWindow(rule.window_seconds);
  return {
    name: rule.name ?? "",
    enabled: rule.enabled,
    description: rule.description ?? "",
    window_amount: String(amount),
    window_unit: unit,
    sequence: [...rule.sequence],
    group_by: [...rule.group_by],
    min_unique_categories:
      rule.min_unique_categories === null ? "" : String(rule.min_unique_categories),
    severity: rule.severity ?? "medium",
    confidence: String(rule.confidence),
    recommendations: rule.recommendations.join("\n"),
    tags: [...rule.tags],
    mitre_ids: [...(rule.mitre_ids ?? [])],
  };
}

/** Копия для «Копировать»: id выдаёт backend, копия создаётся отключённой */
export const correlationRuleToCopyValues = (rule: CorrelationRuleType): CorrelationRuleFormValues => ({
  ...correlationRuleToFormValues(rule),
  enabled: false,
});

/** Тело POST/PUT /correlation-rules/ — без scenario_type */
export function formValuesToPayload(
  values: CorrelationRuleFormValues,
): CorrelationRuleRequestCreateUpdateType {
  const minCategories = values.min_unique_categories.trim();
  return {
    name: values.name.trim() || null,
    enabled: values.enabled,
    description: values.description.trim(),
    window_seconds: windowToSeconds(Number(values.window_amount), values.window_unit),
    sequence: values.sequence.map((step) => step.trim()).filter(Boolean),
    group_by: values.group_by,
    min_unique_categories: minCategories ? Number(minCategories) : null,
    severity: values.severity,
    confidence: Number(values.confidence),
    recommendations: values.recommendations
      .split("\n")
      .map((line) => line.replace(/^\s*[•\-*]\s*/, "").trim())
      .filter(Boolean),
    tags: values.tags,
    mitre_ids: values.mitre_ids,
  };
}

/** Заглушка для POST /correlation-rules/test: схема теста всё ещё требует scenario_type,
 * а в форме правила этого поля больше нет */
export const TEST_SCENARIO_TYPE_FALLBACK = "correlation_test";

export const formValuesToTestRule = (values: CorrelationRuleFormValues): CorrelationRuleTestRule => ({
  ...formValuesToPayload(values),
  scenario_type: TEST_SCENARIO_TYPE_FALLBACK,
});
