import { RuleCreate } from "@/widgets/rules/details";

export function RuleCreatePage({ copyFrom, folderId }: { copyFrom?: string; folderId?: string }) {
  return <RuleCreate copyFrom={copyFrom} folderId={folderId} />;
}
