import { axiosApi, DEFAULT_LIST_SORT, type ListSortParams } from "@/shared/api";
import type {
  DetectionCategoryCreate,
  AllRulesResponse,
  DetectionCategory,
  DetectionScope,
  QueryFiltersType,
  RuleApiResponse,
  RuleCreateUpdateType,
  RuleDeleteResponse,
  RuleEditorRole,
  RuleStatusPatchType,
  RuleTestRequest,
  RuleTestResponse,
  RuleType,
  RuleFolderAssignmentsResponse,
  RuleFolderAssignResponse,
  RuleFolderCreate,
  RuleFolderDeleteResponse,
  RuleFolderListResponse,
  RuleFolderResponse,
} from "../model/types";

/** GET /rules/ принимает limit строго меньше 20 */
export const RULES_MAX_LIMIT = 19;

export const fetchRules = async (filters: QueryFiltersType) => {
  const result = await axiosApi.get<RuleApiResponse>("/rules/", {
    params: filters,
  });
  return result.data;
};

// Пачка правил; если backend не может отдать пачку (500 из-за одной битой записи),
// перезапрашиваем её по одному правилу и пропускаем только сломанные
async function fetchRulesChunk(offset: number, limit: number, sort: ListSortParams) {
  try {
    const { items } = await fetchRules({ offset, limit, ...sort });
    return { items, failed: 0 };
  } catch {
    const single = await Promise.allSettled(
      Array.from({ length: limit }, (_, index) =>
        fetchRules({ offset: offset + index, limit: 1, ...sort }),
      ),
    );
    const items = single.flatMap((result) =>
      result.status === "fulfilled" ? result.value.items : [],
    );
    return { items, failed: limit - items.length };
  }
}

// total из ответа на одно правило; битая запись на позиции offset даёт 500 — пробуем следующие
async function fetchRulesTotal() {
  let lastError: unknown;
  for (let offset = 0; offset < 5; offset += 1) {
    try {
      return (await fetchRules({ offset, limit: 1 })).total;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

/**
 * Все правила целиком: фильтры по scope/категории/статусу/severity и счётчики раздела
 * backend не считает, поэтому список собирается на клиенте пачками по RULES_MAX_LIMIT.
 * Все пачки запрашиваются с одной сортировкой, чтобы offset указывал на один и тот же порядок
 */
export const fetchAllRules = async (
  sort: ListSortParams = DEFAULT_LIST_SORT,
): Promise<AllRulesResponse> => {
  const first = await fetchRules({ offset: 0, limit: RULES_MAX_LIMIT, ...sort }).catch(
    () => null,
  );
  const total = first?.total ?? (await fetchRulesTotal());

  const offsets: number[] = [];
  for (let offset = first ? RULES_MAX_LIMIT : 0; offset < total; offset += RULES_MAX_LIMIT) {
    offsets.push(offset);
  }
  const chunks = await Promise.all(
    offsets.map((offset) =>
      fetchRulesChunk(offset, Math.min(RULES_MAX_LIMIT, total - offset), sort),
    ),
  );

  const items = [
    ...(first?.items ?? []),
    ...chunks.flatMap((chunk) => chunk.items),
  ];
  return {
    items,
    total,
    failed: Math.max(0, total - items.length),
  };
};

export const fetchRule = async (rule_id: string) => {
  const result = await axiosApi.get<RuleType>(
    `/rules/${encodeURIComponent(rule_id)}`,
  );
  return result.data;
};

export const fetchSeverityHints = async () => {
  const result = await axiosApi.get<string[]>("/rules/enums/severity-hints");
  return result.data;
};

export const fetchDetectionCategories = async () => {
  const result = await axiosApi.get<DetectionCategory[]>(
    "/rules/enums/detection-categories",
  );
  return result.data;
};

/** POST /rules/enums/detection-categories — ответ движка отдаётся как есть (схема пустая) */
export const createDetectionCategory = async (data: DetectionCategoryCreate) => {
  const result = await axiosApi.post<unknown>("/rules/enums/detection-categories", data);
  return result.data;
};

export const fetchDetectionScopes = async () => {
  const result = await axiosApi.get<DetectionScope[]>(
    "/rules/enums/detection-scopes",
  );
  return result.data;
};

// Создавать и изменять правила могут ADMIN (/rules/admin/) и ANALYST (/rules/analyst/);
// удаление, вкл/выкл и тест есть только у админа
const editorBase = (role: RuleEditorRole = "ADMIN") =>
  role === "ANALYST" ? "/rules/analyst" : "/rules/admin";

/** Существует ли правило: GET /rules/?rule_id= отдаёт страницу из одного правила или пустую */
export const ruleExists = async (rule_id: string) => {
  const { items } = await fetchRules({ rule_id, limit: 1, offset: 0 });
  return items.some((rule) => rule.rule_id === rule_id);
};

export const createRule = async ({
  data,
  role,
}: {
  data: RuleCreateUpdateType;
  role?: RuleEditorRole;
}) => {
  const result = await axiosApi.post<RuleType>(`${editorBase(role)}/`, data);
  return result.data;
};

export const deleteRule = async (rule_id: string) => {
  const result = await axiosApi.delete<RuleDeleteResponse>(
    `/rules/admin/${encodeURIComponent(rule_id)}`,
  );
  return result.data;
};

export async function updateRule({
  rule_id,
  data,
  role,
}: {
  rule_id: string;
  data: RuleCreateUpdateType;
  role?: RuleEditorRole;
}): Promise<RuleType> {
  const result = await axiosApi.put<RuleType>(
    `${editorBase(role)}/${encodeURIComponent(rule_id)}`,
    data,
  );
  return result.data;
}

export async function patchRuleStatus({
  rule_id,
  data,
}: {
  rule_id: string;
  data: RuleStatusPatchType;
}): Promise<RuleType> {
  const result = await axiosApi.patch<RuleType>(
    `/rules/admin/${encodeURIComponent(rule_id)}`,
    data,
  );
  return result.data;
}

export const testRule = async (data: RuleTestRequest) => {
  const result = await axiosApi.post<RuleTestResponse>("/rules/admin/test", data);
  return result.data;
};

/** GET /detection-rule-folders/ — папки правил обнаружения */
export async function fetchRuleFolders() {
  const result = await axiosApi.get<RuleFolderListResponse>("/detection-rule-folders/");
  return result.data.items;
}

/** GET /detection-rule-folders/assignments — привязки правил к папкам (правила без папки не входят) */
export async function fetchRuleFolderAssignments() {
  const result = await axiosApi.get<RuleFolderAssignmentsResponse>("/detection-rule-folders/assignments");
  return result.data.items;
}

export async function createRuleFolder(data: RuleFolderCreate) {
  const result = await axiosApi.post<RuleFolderResponse>("/detection-rule-folders/", data);
  return result.data;
}

const ruleFolderPath = (folderId: string) => `/detection-rule-folders/${encodeURIComponent(folderId)}`;

/** PUT /detection-rule-folders/{folder_id} — переименовать */
export async function updateRuleFolder({ folder_id, data }: { folder_id: string; data: RuleFolderCreate }) {
  const result = await axiosApi.put<RuleFolderResponse>(ruleFolderPath(folder_id), data);
  return result.data;
}

/** DELETE /detection-rule-folders/{folder_id} — только пустую папку, иначе 409 */
export async function deleteRuleFolder(folderId: string) {
  const result = await axiosApi.delete<RuleFolderDeleteResponse>(ruleFolderPath(folderId));
  return result.data;
}

/** PUT /detection-rule-folders/rules/{rule_id} — положить правило в папку; null убирает из папки */
export async function assignRuleFolder({ rule_id, folder_id }: { rule_id: string; folder_id: string | null }) {
  const result = await axiosApi.put<RuleFolderAssignResponse>(
    `/detection-rule-folders/rules/${encodeURIComponent(rule_id)}`,
    { folder_id },
  );
  return result.data;
}
