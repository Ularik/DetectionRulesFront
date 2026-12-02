import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListSortParams } from "@/shared/api";
import type { QueryFiltersType } from "../model/types";
import {
  fetchAllRules,
  fetchDetectionCategories,
  fetchDetectionScopes,
  fetchRule,
  fetchRuleFolderAssignments,
  fetchRuleFolders,
  fetchRules,
  fetchSeverityHints,
} from "./ruleApi";
import { ruleKeys } from "./queryKeys";

export const useRules = (filters: QueryFiltersType) => {
  return useQuery({
    queryKey: ruleKeys.list(filters),
    queryFn: () => fetchRules(filters),
    staleTime: 5 * 60 * 1000, // 5 минут данные считаются "свежими"
    gcTime: 10 * 60 * 1000, // Кэш хранится в памяти 10 минут после размонтирования
  });
};

/** Все правила — для таблицы раздела с фильтрами и счётчиками на клиенте; порядок задаёт backend */
export const useAllRules = (sort?: ListSortParams) => {
  return useQuery({
    queryKey: ruleKeys.allList(sort),
    queryFn: () => fetchAllRules(sort),
    // При смене сортировки таблица показывает прежний порядок, пока грузится новый
    placeholderData: keepPreviousData,
  });
};

export const useRule = (rule_id: string) => {
  return useQuery({
    queryKey: ruleKeys.detail(rule_id),
    queryFn: () => fetchRule(rule_id),
    enabled: Boolean(rule_id),
  });
};

export const useSeverityHints = () => {
  return useQuery({
    queryKey: ruleKeys.severityHints(),
    queryFn: fetchSeverityHints,
    staleTime: Infinity,
  });
};

export const useDetectionCategories = () => {
  return useQuery({
    queryKey: ruleKeys.categories(),
    queryFn: fetchDetectionCategories,
    staleTime: Infinity,
  });
};

export const useDetectionScopes = () => {
  return useQuery({
    queryKey: ruleKeys.scopes(),
    queryFn: fetchDetectionScopes,
    staleTime: Infinity,
  });
};

export const useRuleFolders = () =>
  useQuery({
    queryKey: ruleKeys.folders(),
    queryFn: fetchRuleFolders,
  });

export const useRuleFolderAssignments = () =>
  useQuery({
    queryKey: ruleKeys.folderAssignments(),
    queryFn: fetchRuleFolderAssignments,
  });
