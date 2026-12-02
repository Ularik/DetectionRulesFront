import { cn } from "@/shared/lib/utils";
import { WAZUH_AGENT_STATUS_LABELS, WAZUH_AGENT_STATUS_STYLES } from "../config/status";
import { normalizeWazuhAgentStatus } from "../lib/agent";

/**
 * Статус подключения к Wazuh Manager: Active — зелёный, Disconnected — красный, Never connected — серый.
 * Принимает и значения реестра («active»), и формат карточки («Active»); незнакомое — серым, как есть
 */
export function WazuhAgentStatusBadge({ status }: { status: string | null | undefined }) {
  const known = normalizeWazuhAgentStatus(status);
  const style = WAZUH_AGENT_STATUS_STYLES[known ?? "never_connected"];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        style.badge,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", style.dot)} />
      {known ? WAZUH_AGENT_STATUS_LABELS[known] : status || "—"}
    </span>
  );
}
