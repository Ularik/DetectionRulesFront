import { WazuhAgentDetailPage } from "@/views/wazuh-agent-detail";

export default async function Page({ params }: { params: Promise<{ agent_id: string }> }) {
  const { agent_id } = await params;
  // params приходят URL-кодированными — декодируем, routes.* и запрос закодируют заново
  return <WazuhAgentDetailPage agentId={decodeURIComponent(agent_id)} />;
}
