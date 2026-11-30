import { CorrelationRuleCreate } from "@/widgets/correlation-rules/details";

export function CorrelationRuleCreatePage({ copyFrom, folderId }: { copyFrom?: string; folderId?: string }) {
  return <CorrelationRuleCreate copyFrom={copyFrom} folderId={folderId} />;
}
