import { axiosApi } from "@/shared/api";
import type {
  WazuhAgentActivityType,
  WazuhAgentDetailType,
  WazuhAgentsParams,
  WazuhAgentsResponse,
} from "../model/types";

/** GET /wazuh-agents/ — реестр агентов без пагинации; фильтрует и сортирует backend */
export async function fetchWazuhAgents(params: WazuhAgentsParams) {
  const result = await axiosApi.get<WazuhAgentsResponse>("/wazuh-agents/", { params });
  return result.data;
}

const agentPath = (agentId: string) => `/wazuh-agents/${encodeURIComponent(agentId)}`;

/** GET /wazuh-agents/{agent_id} — карточка агента; 404 «Агент Wazuh не найден или недоступен» */
export async function fetchWazuhAgent(agentId: string) {
  const result = await axiosApi.get<WazuhAgentDetailType>(agentPath(agentId));
  return result.data;
}

/** GET /wazuh-agents/{agent_id}/activity — события, алерты и инциденты за период */
export async function fetchWazuhAgentActivity(agentId: string) {
  const result = await axiosApi.get<WazuhAgentActivityType>(`${agentPath(agentId)}/activity`);
  return result.data;
}
