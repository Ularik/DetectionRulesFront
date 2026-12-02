"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegments } from "next/navigation";
import { WazuhAgentsList } from "@/widgets/wazuh-agents/list";

function decodeSegment(segment: string | undefined) {
  if (!segment) return null;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

// Как в «Источниках»: таблица живёт в layout раздела (фильтры и страница не сбрасываются),
// карточка агента (children) открывается справа
export function WazuhAgentsLayout({ children }: { children: ReactNode }) {
  const selectedId = decodeSegment(useSelectedLayoutSegments()[0]);
  return <WazuhAgentsList selectedId={selectedId} detail={selectedId ? children : undefined} />;
}
