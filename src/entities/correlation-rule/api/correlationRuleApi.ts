import { axiosApi, DEFAULT_LIST_SORT, type ListSortParams } from "@/shared/api";
import type {
  CorrelationFolderAssignmentsResponse,
  CorrelationFolderAssignResponse,
  CorrelationFolderCreate,
  CorrelationFolderDeleteResponse,
  CorrelationFolderListResponse,
  CorrelationFolderResponse,
  CorrelationGroupByResponse,
  CorrelationRuleDeleteResponse,
  CorrelationRuleRequestCreateUpdateType,
  CorrelationRuleStatusType,
  CorrelationRuleTestRequest,
  CorrelationRuleTestResponse,
  CorrelationRuleType,
  ScenarioTypeCreate,
  ScenarioTypeCreateResponse,
  ScenarioTypeDeleteResponse,
  ScenarioTypeUpdate,
  ScenarioTypesResponse,
  SequenceValueType,
} from "../model/types";

const rulePath = (correlationId: string) =>
  `/correlation-rules/${encodeURIComponent(correlationId)}`;

/** GET /correlation-rules/ — массив без пагинации и фильтров, отсортированный backend */
export async function fetchCorrelationRules(sort: ListSortParams = DEFAULT_LIST_SORT) {
  const result = await axiosApi.get<CorrelationRuleType[]>("/correlation-rules/", { params: sort });
  return result.data;
}

export async function fetchCorrelationRule(correlationId: string) {
  const result = await axiosApi.get<CorrelationRuleType>(rulePath(correlationId));
  return result.data;
}

/** POST /correlation-rules/ отвечает 201; схема ответа в OpenAPI не описана — ожидаем правило */
export async function createCorrelationRule(data: CorrelationRuleRequestCreateUpdateType) {
  const result = await axiosApi.post<Partial<CorrelationRuleType> | null>(
    "/correlation-rules/",
    data,
  );
  return result.data;
}

export async function updateCorrelationRule({
  correlation_id,
  data,
}: {
  correlation_id: string;
  data: CorrelationRuleRequestCreateUpdateType;
}) {
  const result = await axiosApi.put<CorrelationRuleType>(rulePath(correlation_id), data);
  return result.data;
}

export async function deleteCorrelationRule(correlationId: string) {
  const result = await axiosApi.delete<CorrelationRuleDeleteResponse>(rulePath(correlationId));
  return result.data;
}

/** PATCH /correlation-rules/{id}/status — возвращает правило в актуальном состоянии */
export async function patchCorrelationRuleStatus({
  correlation_id,
  data,
}: {
  correlation_id: string;
  data: CorrelationRuleStatusType;
}) {
  const result = await axiosApi.patch<CorrelationRuleType>(
    `${rulePath(correlation_id)}/status`,
    data,
  );
  return result.data;
}

/** POST /correlation-rules/test — прогон правила на инцидентах без сохранения */
export async function testCorrelationRule(data: CorrelationRuleTestRequest) {
  const result = await axiosApi.post<CorrelationRuleTestResponse>("/correlation-rules/test", data);
  return result.data;
}

/** GET /attack-types/sequence — справочник значений sequence (до переезда: /correlation-rules/sequence) */
export async function fetchSequenceOptions() {
  const result = await axiosApi.get<SequenceValueType[]>("/attack-types/sequence");
  return result.data;
}

/** GET /correlation-rules/group-by-fields отдаёт { items, count } */
export async function fetchGroupByFields() {
  const result = await axiosApi.get<CorrelationGroupByResponse>(
    "/correlation-rules/group-by-fields",
  );
  return result.data.items;
}

/** GET /correlation-rules/scenario-types отдаёт { items, count } */
export async function fetchScenarioTypes() {
  const result = await axiosApi.get<ScenarioTypesResponse>("/correlation-rules/scenario-types");
  return result.data.items;
}

/** POST /correlation-rules/scenario-types — добавить значение в справочник scenario_type */
export async function createScenarioType(data: ScenarioTypeCreate) {
  const result = await axiosApi.post<ScenarioTypeCreateResponse>(
    "/correlation-rules/scenario-types",
    data,
  );
  return result.data;
}

const scenarioTypePath = (value: string) =>
  `/correlation-rules/scenario-types/${encodeURIComponent(value)}`;

/** PUT /correlation-rules/scenario-types/{value} — системные типы изменить нельзя (403) */
export async function updateScenarioType({ value, data }: { value: string; data: ScenarioTypeUpdate }) {
  const result = await axiosApi.put<ScenarioTypeCreateResponse>(scenarioTypePath(value), data);
  return result.data;
}

/** DELETE /correlation-rules/scenario-types/{value} — только добавленные вручную типы (иначе 403) */
export async function deleteScenarioType(value: string) {
  const result = await axiosApi.delete<ScenarioTypeDeleteResponse>(scenarioTypePath(value));
  return result.data;
}

/** GET /correlation-folders/ — папки правил корреляции */
export async function fetchCorrelationFolders() {
  const result = await axiosApi.get<CorrelationFolderListResponse>("/correlation-folders/");
  return result.data.items;
}

/** GET /correlation-folders/assignments — привязки правил к папкам (правила без папки не входят) */
export async function fetchCorrelationFolderAssignments() {
  const result = await axiosApi.get<CorrelationFolderAssignmentsResponse>(
    "/correlation-folders/assignments",
  );
  return result.data.items;
}

export async function createCorrelationFolder(data: CorrelationFolderCreate) {
  const result = await axiosApi.post<CorrelationFolderResponse>("/correlation-folders/", data);
  return result.data;
}

const folderPath = (folderId: string) => `/correlation-folders/${encodeURIComponent(folderId)}`;

/** PUT /correlation-folders/{folder_id} — переименовать или сменить тактику (оба поля обязательны) */
export async function updateCorrelationFolder({
  folder_id,
  data,
}: {
  folder_id: string;
  data: CorrelationFolderCreate;
}) {
  const result = await axiosApi.put<CorrelationFolderResponse>(folderPath(folder_id), data);
  return result.data;
}

/** DELETE /correlation-folders/{folder_id} — только пустую папку, иначе 409 */
export async function deleteCorrelationFolder(folderId: string) {
  const result = await axiosApi.delete<CorrelationFolderDeleteResponse>(folderPath(folderId));
  return result.data;
}

/** PUT /correlation-folders/rules/{correlation_id} — положить правило в папку; null убирает из папки */
export async function assignCorrelationRuleFolder({
  correlation_id,
  folder_id,
}: {
  correlation_id: string;
  folder_id: string | null;
}) {
  const result = await axiosApi.put<CorrelationFolderAssignResponse>(
    `/correlation-folders/rules/${encodeURIComponent(correlation_id)}`,
    { folder_id },
  );
  return result.data;
}
