"use client";

import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/shared/lib/errors";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { Field } from "@/shared/ui/form";
import { useAssignCorrelationRuleFolder } from "../model/mutations";
import { NO_FOLDER } from "../model/useFolderOptions";
import { RuleFolderSelect } from "./RuleFolderSelect";

/** «Переместить в папку» для одного или нескольких правил */
export function AssignFolderDialog({
  ruleIds,
  initialFolderId,
  onOpenChange,
  onAssigned,
}: {
  /** Пустой массив — диалог закрыт */
  ruleIds: string[];
  /** Текущая папка (если у всех правил она одна) */
  initialFolderId?: string | null;
  onOpenChange: (open: boolean) => void;
  onAssigned?: (ruleIds: string[]) => void;
}) {
  const open = ruleIds.length > 0;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white sm:max-w-md">
        {open && (
          <AssignFolderForm
            ruleIds={ruleIds}
            initialFolderId={initialFolderId ?? NO_FOLDER}
            onClose={() => onOpenChange(false)}
            onAssigned={onAssigned}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AssignFolderForm({
  ruleIds,
  initialFolderId,
  onClose,
  onAssigned,
}: {
  ruleIds: string[];
  initialFolderId: string;
  onClose: () => void;
  onAssigned?: (ruleIds: string[]) => void;
}) {
  const [folderId, setFolderId] = useState(initialFolderId);
  const [isSaving, setIsSaving] = useState(false);
  const { mutateAsync } = useAssignCorrelationRuleFolder();
  const single = ruleIds.length === 1;

  const save = async () => {
    setIsSaving(true);
    const results = await Promise.allSettled(
      ruleIds.map((correlation_id) => mutateAsync({ correlation_id, folder_id: folderId || null })),
    );
    setIsSaving(false);
    const done = ruleIds.filter((_, index) => results[index].status === "fulfilled");
    const failed = results.find((result) => result.status === "rejected");
    if (done.length) {
      toast.success(
        folderId
          ? single
            ? `Правило ${done[0]} перемещено в папку`
            : `Перемещено в папку правил: ${done.length}`
          : single
            ? `Правило ${done[0]} убрано из папки`
            : `Убрано из папок правил: ${done.length}`,
      );
      onAssigned?.(done);
    }
    if (failed?.status === "rejected") {
      toast.error(getErrorMessage(failed.reason, `Не удалось переместить правил: ${ruleIds.length - done.length}`));
    }
    onClose();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-1 pr-8">
        <DialogTitle className="text-ink">Переместить в папку</DialogTitle>
        <DialogDescription className="text-xs break-words text-ink-muted">
          {single ? `Правило ${ruleIds[0]}` : `Выбрано правил: ${ruleIds.length}`}. Папка не влияет на работу
          правила — только на группировку в списке.
        </DialogDescription>
      </div>
      <Field label="Папка">
        <RuleFolderSelect value={folderId} onChange={setFolderId} />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" disabled={isSaving} onClick={onClose}>
          Отмена
        </Button>
        <Button disabled={isSaving} onClick={save}>
          {isSaving ? "Сохранение..." : "Переместить"}
        </Button>
      </div>
    </div>
  );
}
