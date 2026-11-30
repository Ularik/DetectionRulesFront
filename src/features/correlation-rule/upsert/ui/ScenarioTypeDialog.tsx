"use client";

import { toast } from "sonner";
import { getErrorMessage } from "@/shared/lib/errors";
import { ReferenceItemDialog } from "@/shared/ui/reference-item-dialog";
import { useCreateScenarioType } from "../model/mutations";

// Окно «Добавить тип сценария» из формы правила (макет public/images/scenarion-types.jpeg):
// POST /correlation-rules/scenario-types, новое значение сразу подставляется в поле формы

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Значения, которые уже есть в справочнике */
  existingValues: readonly string[];
  /** Вызывается с value созданного типа — форма подставляет его в поле */
  onCreated: (value: string) => void;
};

export function ScenarioTypeDialog({ open, onOpenChange, existingValues, onCreated }: Props) {
  const createScenarioType = useCreateScenarioType();

  return (
    <ReferenceItemDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Добавить тип сценария"
      description="Созданное значение сразу доступно в формах правил обнаружения и корреляции."
      existingValues={existingValues}
      placeholders={{
        value: "linux_shell_execution",
        label: "Linux Shell Execution",
        description: "Сценарий выполнения shell-команд и скриптов Linux",
      }}
      pending={createScenarioType.isPending}
      onSubmit={async (values) => {
        try {
          const { scenario_type } = await createScenarioType.mutateAsync(values);
          toast.success(`Тип сценария «${values.label}» добавлен`);
          onCreated(scenario_type?.value ?? values.value);
        } catch (error) {
          toast.error(getErrorMessage(error, "Не удалось добавить тип сценария"));
          throw error;
        }
      }}
    />
  );
}
