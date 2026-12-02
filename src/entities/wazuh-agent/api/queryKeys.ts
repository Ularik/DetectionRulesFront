import type { WazuhAgentsParams } from "../model/types";

export const wazuhAgentKeys = {
  all: ["wazuh-agents"] as const,
  lists: () => [...wazuhAgentKeys.all, "list"] as const,
  list: (params: WazuhAgentsParams) => [...wazuhAgentKeys.lists(), params] as const,
  details: () => [...wazuhAgentKeys.all, "detail"] as const,
  detail: (agentId: string) => [...wazuhAgentKeys.details(), agentId] as const,
  activity: (agentId: string) => [...wazuhAgentKeys.detail(agentId), "activity"] as const,
};
