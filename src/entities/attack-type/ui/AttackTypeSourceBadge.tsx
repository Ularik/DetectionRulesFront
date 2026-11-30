import { cn } from "@/shared/lib/utils";
import { ATTACK_TYPE_SOURCE_LABELS, ATTACK_TYPE_SOURCE_STYLES } from "../config/source";
import type { AttackTypeSource } from "../model/types";

export function AttackTypeSourceBadge({ source }: { source: AttackTypeSource | string | null }) {
  if (!source) return <span className="text-ink-muted">—</span>;
  const known = source === "system" || source === "custom";
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        known ? ATTACK_TYPE_SOURCE_STYLES[source] : "bg-gray-100 text-gray-600",
      )}
    >
      {known ? ATTACK_TYPE_SOURCE_LABELS[source] : source}
    </span>
  );
}
