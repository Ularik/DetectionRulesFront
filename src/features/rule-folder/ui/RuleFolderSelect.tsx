"use client";

import { useMemo } from "react";
import { useRuleFolders } from "@/entities/rule";
import { SearchSelect } from "@/shared/ui/form";

/** Выбор папки правила обнаружения; "" — без папки */
export function RuleFolderSelect({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (folderId: string) => void;
  disabled?: boolean;
}) {
  const { data, isPending, isError } = useRuleFolders();
  const options = useMemo(
    () => [
      { value: "", label: "Без папки" },
      ...[...(data ?? [])]
        .sort((a, b) => a.name.localeCompare(b.name, "ru"))
        .map((folder) => ({ value: folder.folder_id, label: folder.name })),
    ],
    [data],
  );
  return (
    <SearchSelect
      value={value}
      onChange={onChange}
      options={options}
      loading={isPending}
      disabled={disabled}
      placeholder="Без папки"
      searchPlaceholder="Название папки…"
      emptyText={isError ? "Не удалось загрузить папки" : "Ничего не найдено"}
      ariaLabel="Папка правила"
    />
  );
}
