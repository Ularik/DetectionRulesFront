import { WazuhAgentDetails } from "@/widgets/wazuh-agents/details";

export function WazuhAgentDetailPage({ agentId }: { agentId: string }) {
  return <WazuhAgentDetails agentId={agentId} />;
}
