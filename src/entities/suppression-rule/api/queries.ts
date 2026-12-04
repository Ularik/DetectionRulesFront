import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DEFAULT_LIST_SORT, type ListSortParams } from "@/shared/api";
import {
  fetchSuppressionMatchFields,
  generateSuppressionTestIncident,
  fetchSuppressionRule,
  fetchSuppressionRules,
} from "./suppressionRuleApi";
import type { SuppressionRuleCreateType } from "../model/types";

export const suppressionRuleKeys = {
  all: ["suppression-rules"] as const,
  lists: () => [...suppressionRuleKeys.all, "list"] as const,
  list: (sort: ListSortParams = DEFAULT_LIST_SORT) => [...suppressionRuleKeys.lists(), sort] as const,
  detail: (suppressionId: string) => [...suppressionRuleKeys.all, "detail", suppressionId] as const,
  matchFields: () => [...suppressionRuleKeys.all, "match-fields"] as const,
  /** requestId — номер генерации: каждое нажатие «Сгенерировать» даёт новый запрос */
  generatedTest: (requestId: number, rule: SuppressionRuleCreateType) =>
    [...suppressionRuleKeys.all, "generate-test", requestId, rule] as const,
};

export function useSuppressionRules(sort?: ListSortParams) {
  return useQuery({
    queryKey: suppressionRuleKeys.list(sort),
    queryFn: () => fetchSuppressionRules(sort),
    placeholderData: keepPreviousData,
  });
}

export function useSuppressionRule(suppressionId: string) {
  return useQuery({
    queryKey: suppressionRuleKeys.detail(suppressionId),
    queryFn: () => fetchSuppressionRule(suppressionId),
    enabled: Boolean(suppressionId),
  });
}

/** Метаданные полей match: подписи и подсказки для формы */
export function useSuppressionMatchFields() {
  return useQuery({
    queryKey: suppressionRuleKeys.matchFields(),
    queryFn: fetchSuppressionMatchFields,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * POST /generate-test — инцидент под условия правила (шаг 1 теста).
 * Query, а не мутация: запрос стартует при открытии вкладки, а useMutation, вызванный из эффекта,
 * теряет результат при повторном монтировании (StrictMode) и навсегда остаётся в pending
 */
export function useSuppressionTestIncident(requestId: number, rule: SuppressionRuleCreateType) {
  return useQuery({
    queryKey: suppressionRuleKeys.generatedTest(requestId, rule),
    queryFn: () => generateSuppressionTestIncident(rule),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
}
