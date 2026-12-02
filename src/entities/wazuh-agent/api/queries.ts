import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import type { WazuhAgentsParams } from "../model/types";
import { fetchWazuhAgent, fetchWazuhAgentActivity, fetchWazuhAgents } from "./wazuhAgentApi";
import { wazuhAgentKeys } from "./queryKeys";

export const useWazuhAgents = (params: WazuhAgentsParams) =>
  useQuery({
    queryKey: wazuhAgentKeys.list(params),
    queryFn: () => fetchWazuhAgents(params),
    // При смене фильтра или сортировки таблица показывает прежние данные, пока грузятся новые
    placeholderData: keepPreviousData,
  });

// 404 — агента нет или он недоступен: повторять запрос бессмысленно
const retryUnlessNotFound = (failureCount: number, error: unknown) =>
  !(isAxiosError(error) && error.response?.status === 404) && failureCount < 1;

export const useWazuhAgent = (agentId: string) =>
  useQuery({
    queryKey: wazuhAgentKeys.detail(agentId),
    queryFn: () => fetchWazuhAgent(agentId),
    enabled: Boolean(agentId),
    retry: retryUnlessNotFound,
  });

export const useWazuhAgentActivity = (agentId: string) =>
  useQuery({
    queryKey: wazuhAgentKeys.activity(agentId),
    queryFn: () => fetchWazuhAgentActivity(agentId),
    enabled: Boolean(agentId),
    retry: retryUnlessNotFound,
  });
