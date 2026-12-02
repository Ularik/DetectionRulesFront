import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DEFAULT_LIST_SORT, type ListSortParams } from "@/shared/api";
import {
  fetchSuppressionActionFields,
  fetchSuppressionMatchFields,
  fetchSuppressionRule,
  fetchSuppressionRules,
} from "./suppressionRuleApi";

export const suppressionRuleKeys = {
  all: ["suppression-rules"] as const,
  lists: () => [...suppressionRuleKeys.all, "list"] as const,
  list: (sort: ListSortParams = DEFAULT_LIST_SORT) => [...suppressionRuleKeys.lists(), sort] as const,
  detail: (suppressionId: string) => [...suppressionRuleKeys.all, "detail", suppressionId] as const,
  matchFields: () => [...suppressionRuleKeys.all, "match-fields"] as const,
  actionFields: () => [...suppressionRuleKeys.all, "action-fields"] as const,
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

/** Метаданные полей action: подписи и подсказки для вкладки «Действие» */
export function useSuppressionActionFields() {
  return useQuery({
    queryKey: suppressionRuleKeys.actionFields(),
    queryFn: fetchSuppressionActionFields,
    staleTime: 10 * 60 * 1000,
  });
}
