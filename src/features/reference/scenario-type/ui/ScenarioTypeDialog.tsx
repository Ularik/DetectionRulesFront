"use client";

import { toast } from "sonner";
import { getErrorMessage } from "@/shared/lib/errors";
import { ReferenceItemDialog } from "@/shared/ui/reference-item-dialog";
import { useCreateScenarioType, useUpdateScenarioType } from "../model/mutations";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Значение для редактирования; без него — создание */
  item?: { value: string; label: string } | null;
  existingValues?: readonly string[];
};

// Создание и изменение типа сценария. GET справочника не отдаёт описание, поэтому при изменении
// описание нужно ввести заново — PUT перезаписывает его
export function ScenarioTypeDialog({ open, onOpenChange, item, existingValues }: Props) {
  const createMutation = useCreateScenarioType();
  const updateMutation = useUpdateScenarioType();

  return (
    <ReferenceItemDialog
      open={open}
      onOpenChange={onOpenChange}
      title={item ? "Изменить тип сценария" : "Добавить тип сценария"}
      description={
        item
          ? "Текущее описание справочник не возвращает — при сохранении будет записано указанное ниже."
          : "Созданное значение сразу доступно в формах правил обнаружения и корреляции."
      }
      initial={item ?? undefined}
      existingValues={existingValues}
      placeholders={{
        value: "linux_shell_execution",
        label: "Linux Shell Execution",
        description: "Сценарий выполнения shell-команд и скриптов Linux",
      }}
      pending={createMutation.isPending || updateMutation.isPending}
      onSubmit={async (values) => {
        try {
          if (item) {
            await updateMutation.mutateAsync({
              value: item.value,
              data: { label: values.label, description: values.description },
            });
            toast.success(`Тип сценария «${values.label}» сохранён`);
          } else {
            await createMutation.mutateAsync(values);
            toast.success(`Тип сценария «${values.label}» добавлен`);
          }
        } catch (error) {
          toast.error(
            getErrorMessage(
              error,
              item ? "Не удалось изменить тип сценария: системные значения менять нельзя" : "Не удалось добавить тип сценария",
            ),
          );
          throw error;
        }
      }}
    />
  );
}
