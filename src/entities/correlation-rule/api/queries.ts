import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListSortParams } from "@/shared/api";
import {
  fetchCorrelationRule,
  fetchCorrelationFolderAssignments,
  fetchCorrelationFolders,
  fetchCorrelationRules,
  fetchGroupByFields,
  fetchScenarioTypes,
  fetchSequenceOptions,
} from "./correlationRuleApi";
import { correlationRuleKeys } from "./queryKeys";

export const useCorrelationRules = (sort?: ListSortParams) =>
  useQuery({
    queryKey: correlationRuleKeys.list(sort),
    queryFn: () => fetchCorrelationRules(sort),
    placeholderData: keepPreviousData,
  });

export const useCorrelationRule = (correlationId: string) =>
  useQuery({
    queryKey: correlationRuleKeys.detail(correlationId),
    queryFn: () => fetchCorrelationRule(correlationId),
    enabled: Boolean(correlationId),
  });

export const useSequenceOptions = () =>
  useQuery({
    queryKey: correlationRuleKeys.sequenceOptions(),
    queryFn: fetchSequenceOptions,
    staleTime: Infinity,
  });

export const useGroupByFields = () =>
  useQuery({
    queryKey: correlationRuleKeys.groupByFields(),
    queryFn: fetchGroupByFields,
    staleTime: Infinity,
  });

export const useScenarioTypes = () =>
  useQuery({
    queryKey: correlationRuleKeys.scenarioTypes(),
    queryFn: fetchScenarioTypes,
    staleTime: Infinity,
  });

export const useCorrelationFolders = () =>
  useQuery({
    queryKey: correlationRuleKeys.folders(),
    queryFn: fetchCorrelationFolders,
  });

export const useCorrelationFolderAssignments = () =>
  useQuery({
    queryKey: correlationRuleKeys.folderAssignments(),
    queryFn: fetchCorrelationFolderAssignments,
  });
