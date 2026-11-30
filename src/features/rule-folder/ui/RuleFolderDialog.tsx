"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { RuleFolder } from "@/entities/rule";
import { getErrorMessage } from "@/shared/lib/errors";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { Field, controlClass } from "@/shared/ui/form";
import { useCreateRuleFolder, useUpdateRuleFolder } from "../model/mutations";

const NAME_MAX = 120;

/** Создание (folder не передан) или переименование папки правил обнаружения */
export function RuleFolderDialog({
  open,
  onOpenChange,
  folder,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folder?: RuleFolder | null;
  onSaved?: (folder: RuleFolder) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white sm:max-w-md">
        {open && (
          <RuleFolderForm folder={folder ?? undefined} onClose={() => onOpenChange(false)} onSaved={onSaved} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RuleFolderForm({
  folder,
  onClose,
  onSaved,
}: {
  folder?: RuleFolder;
  onClose: () => void;
  onSaved?: (folder: RuleFolder) => void;
}) {
  const isEdit = Boolean(folder);
  const [name, setName] = useState(folder?.name ?? "");
  const [error, setError] = useState<string>();
  const createFolder = useCreateRuleFolder();
  const updateFolder = useUpdateRuleFolder();
  const isSaving = createFolder.isPending || updateFolder.isPending;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    // Диалог — портал: React-событие submit иначе всплывёт до внешней формы, если она есть
    event.stopPropagation();
    const trimmed = name.trim();
    const nextError = !trimmed
      ? "Укажите название папки"
      : trimmed.length > NAME_MAX
        ? `Не больше ${NAME_MAX} символов`
        : undefined;
    setError(nextError);
    if (nextError) return;

    const callbacks = {
      onSuccess: ({ folder: saved }: { folder: RuleFolder }) => {
        toast.success(isEdit ? `Папка «${saved.name}» сохранена` : `Папка «${saved.name}» создана`);
        onSaved?.(saved);
        onClose();
      },
      onError: (mutationError: unknown) =>
        toast.error(
          getErrorMessage(
            mutationError,
            `Не удалось ${isEdit ? "сохранить" : "создать"} папку: возможно, папка с таким названием уже есть`,
          ),
        ),
    };
    if (folder) updateFolder.mutate({ folder_id: folder.folder_id, data: { name: trimmed } }, callbacks);
    else createFolder.mutate({ name: trimmed }, callbacks);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="space-y-1 pr-8">
        <DialogTitle className="text-ink">
          {isEdit ? "Переименование папки" : "Новая папка правил обнаружения"}
        </DialogTitle>
        <DialogDescription className="text-xs text-ink-muted">Название папки должно быть уникальным.</DialogDescription>
      </div>

      <Field label="Название" required error={error} counter={`${name.length} / ${NAME_MAX}`}>
        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(undefined);
          }}
          placeholder="Веб-атаки"
          maxLength={NAME_MAX}
          autoFocus
          autoComplete="off"
          aria-invalid={Boolean(error) || undefined}
          className={controlClass}
        />
      </Field>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-10 items-center rounded-lg border border-line bg-surface-muted px-4 text-sm text-ink hover:bg-line-muted"
        >
          Отмена
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex h-10 items-center rounded-lg bg-brand-light px-5 text-sm font-semibold text-white hover:bg-brand disabled:opacity-60"
        >
          {isSaving ? "Сохранение..." : isEdit ? "Сохранить" : "Создать"}
        </button>
      </div>
    </form>
  );
}
