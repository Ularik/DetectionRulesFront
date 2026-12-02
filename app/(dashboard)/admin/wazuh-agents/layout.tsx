import type { ReactNode } from "react";
import { WazuhAgentsLayout } from "@/views/wazuh-agents";

export default function Layout({ children }: { children: ReactNode }) {
  return <WazuhAgentsLayout>{children}</WazuhAgentsLayout>;
}
