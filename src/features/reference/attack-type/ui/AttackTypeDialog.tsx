"use client";

import { toast } from "sonner";
import { getErrorMessage } from "@/shared/lib/errors";
import { ReferenceItemDialog } from "@/shared/ui/reference-item-dialog";
import { useCreateAttackType, useUpdateAttackType } from "../model/mutations";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Значение для редактирования; без него — создание */
  item?: { value: string; label: string; description?: string } | null;
  existingValues?: readonly string[];
};

// Создание и изменение типа атаки (только custom: системные backend менять не даёт)
export function AttackTypeDialog({ open, onOpenChange, item, existingValues }: Props) {
  const createMutation = useCreateAttackType();
  const updateMutation = useUpdateAttackType();

  return (
    <ReferenceItemDialog
      open={open}
      onOpenChange={onOpenChange}
      title={item ? "Изменить тип атаки" : "Добавить тип атаки"}
      description={
        item
          ? "Технический ID изменить нельзя — меняются название и описание."
          : "Созданное значение сразу доступно в формах правил обнаружения, корреляции и подавления."
      }
      initial={item ?? undefined}
      existingValues={existingValues}
      placeholders={{
        value: "linux_execution",
        label: "Linux Execution",
        description: "Выполнение команд и скриптов в ОС Linux",
      }}
      pending={createMutation.isPending || updateMutation.isPending}
      onSubmit={async (values) => {
        try {
          if (item) {
            await updateMutation.mutateAsync({
              value: item.value,
              data: { label: values.label, description: values.description },
            });
            toast.success(`Тип атаки «${values.label}» сохранён`);
          } else {
            await createMutation.mutateAsync(values);
            toast.success(`Тип атаки «${values.label}» добавлен`);
          }
        } catch (error) {
          toast.error(
            getErrorMessage(
              error,
              item ? "Не удалось изменить тип атаки: системные значения менять нельзя" : "Не удалось добавить тип атаки",
            ),
          );
          throw error;
        }
      }}
    />
  );
}
