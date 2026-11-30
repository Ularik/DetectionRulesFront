"use client";

import { SearchSelect } from "@/shared/ui/form";
import { useFolderOptions } from "../model/useFolderOptions";

/** Выбор папки правила; "" — без папки */
export function RuleFolderSelect({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (folderId: string) => void;
  disabled?: boolean;
}) {
  const { options, isPending, isError } = useFolderOptions({ withNone: true });
  return (
    <SearchSelect
      value={value}
      onChange={onChange}
      options={options}
      loading={isPending}
      disabled={disabled}
      placeholder="Без папки"
      searchPlaceholder="Папка или тактика…"
      emptyText={isError ? "Не удалось загрузить папки" : "Ничего не найдено"}
      ariaLabel="Папка правила"
    />
  );
}
