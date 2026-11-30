import { useMemo } from "react";
import { useCorrelationFolders } from "@/entities/correlation-rule";
import { useMitreTactics } from "@/entities/mitre-technique";
import type { SearchSelectOption } from "@/shared/ui/form";

/** Значение «Без папки» в выпадающих списках (folder_id не бывает пустым) */
export const NO_FOLDER = "";

/** Папки для SearchSelect: сортировка по тактике и названию, тактика — подписью */
export function useFolderOptions({ withNone = false }: { withNone?: boolean } = {}) {
  const foldersQuery = useCorrelationFolders();
  const { data: tactics = [] } = useMitreTactics();

  const options = useMemo<SearchSelectOption[]>(() => {
    const tacticLabel = (value: string) => tactics.find((item) => item.value === value)?.label ?? value;
    const folders = [...(foldersQuery.data ?? [])]
      .sort(
        (a, b) =>
          tacticLabel(a.mitre_tactic).localeCompare(tacticLabel(b.mitre_tactic), "ru") ||
          a.name.localeCompare(b.name, "ru"),
      )
      .map((folder) => ({
        value: folder.folder_id,
        label: folder.name,
        description: tacticLabel(folder.mitre_tactic),
        keywords: folder.mitre_tactic,
      }));
    return withNone ? [{ value: NO_FOLDER, label: "Без папки" }, ...folders] : folders;
  }, [foldersQuery.data, tactics, withNone]);

  return { options, isPending: foldersQuery.isPending, isError: foldersQuery.isError };
}
