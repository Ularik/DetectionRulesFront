import { CorrelationRuleCreatePage } from "@/views/correlation-rule-create";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ copy?: string | string[]; folder?: string | string[] }>;
}) {
  const { copy, folder } = await searchParams;
  // ?copy=<correlation_id> — «Копировать»: форма открывается с копией правила;
  // ?folder=<folder_id> — правило создаётся в папке, выбранной в дереве
  return (
    <CorrelationRuleCreatePage
      copyFrom={typeof copy === "string" ? copy : undefined}
      folderId={typeof folder === "string" ? folder : undefined}
    />
  );
}
