"use client";

import { toast } from "sonner";
import type { RuleFolder } from "@/entities/rule";
import { getErrorMessage } from "@/shared/lib/errors";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { useDeleteRuleFolder } from "../model/mutations";

/** Подтверждение удаления папки правил обнаружения. Backend удаляет только пустую папку (иначе 409) */
export function DeleteRuleFolderDialog({
  folder,
  onOpenChange,
  onDeleted,
}: {
  folder: RuleFolder | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (folderId: string) => void;
}) {
  const { mutate, isPending } = useDeleteRuleFolder();

  const handleDelete = () => {
    if (!folder) return;
    mutate(folder.folder_id, {
      onSuccess: () => {
        toast.success(`Папка «${folder.name}» удалена`);
        onDeleted?.(folder.folder_id);
        onOpenChange(false);
      },
      onError: (error) =>
        toast.error(getErrorMessage(error, "Не удалось удалить папку: возможно, в ней есть правила")),
    });
  };

  return (
    <Dialog open={Boolean(folder)} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle>Удалить папку?</DialogTitle>
        <DialogDescription className="break-words">
          Папка «{folder?.name}» будет удалена. Удалить можно только пустую папку — правила внутри не затрагиваются.
        </DialogDescription>
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button variant="destructive" disabled={isPending} onClick={handleDelete}>
            {isPending ? "Удаление..." : "Удалить"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
