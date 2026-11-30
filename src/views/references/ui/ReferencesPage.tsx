import { ReferencesCatalog, isReferenceTab } from "@/widgets/references/catalog";

/** tab — значение ?tab= из адреса; неизвестное значение открывает первую вкладку */
export function ReferencesPage({ tab }: { tab?: string }) {
  return <ReferencesCatalog initialTab={isReferenceTab(tab) ? tab : undefined} />;
}
