import { axiosApi, DEFAULT_LIST_SORT, type ListSortParams } from "@/shared/api";
import type {
  MatchFieldResponseType,
  SuppressionRuleCreateType,
  SuppressionRuleCreateUpdateResult,
  SuppressionGenerateTestResponse,
  SuppressionRuleDeleteResponse,
  SuppressionRuleTestRequest,
  SuppressionRuleTestResponse,
  SuppressionRuleType,
  SuppressionRuleUpdateType,
} from "../model/types";

const path = (suppressionId: string) => `/supersession-rules/${encodeURIComponent(suppressionId)}`;

/** GET /supersession-rules/ — массив без пагинации, отсортированный backend */
export async function fetchSuppressionRules(sort: ListSortParams = DEFAULT_LIST_SORT) {
  const result = await axiosApi.get<SuppressionRuleType[]>("/supersession-rules/", { params: sort });
  return result.data;
}

export async function fetchSuppressionRule(suppressionId: string) {
  const result = await axiosApi.get<SuppressionRuleType>(path(suppressionId));
  return result.data;
}

/** POST — id правила выдаёт backend */
export async function createSuppressionRule(data: SuppressionRuleCreateType) {
  const result = await axiosApi.post<SuppressionRuleCreateUpdateResult>("/supersession-rules/", data);
  return result.data.rule;
}

export async function updateSuppressionRule({
  suppression_id,
  data,
}: {
  suppression_id: string;
  data: SuppressionRuleUpdateType;
}) {
  const result = await axiosApi.put<SuppressionRuleCreateUpdateResult>(path(suppression_id), data);
  return result.data.rule;
}

export async function patchSuppressionRuleStatus({
  suppression_id,
  enabled,
}: {
  suppression_id: string;
  enabled: boolean;
}) {
  const result = await axiosApi.patch<SuppressionRuleCreateUpdateResult>(
    `${path(suppression_id)}/status`,
    { enabled },
  );
  return result.data.rule;
}

export async function deleteSuppressionRule(suppressionId: string) {
  const result = await axiosApi.delete<SuppressionRuleDeleteResponse>(path(suppressionId));
  return result.data;
}

/** Шаг 1 теста: синтетический инцидент под условия match правила (правило не сохраняется) */
export async function generateSuppressionTestIncident(rule: SuppressionRuleCreateType) {
  const result = await axiosApi.post<SuppressionGenerateTestResponse>("/supersession-rules/generate-test", rule);
  return result.data;
}

/** Шаг 2 теста: проверка правила на инциденте без сохранения */
export async function testSuppressionRule(data: SuppressionRuleTestRequest) {
  const result = await axiosApi.post<SuppressionRuleTestResponse>("/supersession-rules/test", data);
  return result.data;
}

export async function fetchSuppressionMatchFields() {
  const result = await axiosApi.get<MatchFieldResponseType>(
    "/supersession-rules/suppression-match-fields",
  );
  return result.data;
}
