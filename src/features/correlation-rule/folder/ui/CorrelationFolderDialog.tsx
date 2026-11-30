"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { CorrelationFolder } from "@/entities/correlation-rule";
import { useMitreTactics } from "@/entities/mitre-technique";
import { getErrorMessage } from "@/shared/lib/errors";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { Field, SelectBox, controlClass } from "@/shared/ui/form";
import { useCreateCorrelationFolder, useUpdateCorrelationFolder } from "../model/mutations";

const NAME_MAX = 120;

/** Создание (folder не передан) или редактирование папки правил корреляции: название + тактика MITRE */
export function CorrelationFolderDialog({
  open,
  onOpenChange,
  folder,
  defaultTactic,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Редактируемая папка */
  folder?: CorrelationFolder | null;
  /** Тактика новой папки по умолчанию */
  defaultTactic?: string;
  onSaved?: (folder: CorrelationFolder) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white sm:max-w-md">
        {open && (
          <CorrelationFolderForm
            folder={folder ?? undefined}
            defaultTactic={defaultTactic}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CorrelationFolderForm({
  folder,
  defaultTactic = "",
  onClose,
  onSaved,
}: {
  folder?: CorrelationFolder;
  defaultTactic?: string;
  onClose: () => void;
  onSaved?: (folder: CorrelationFolder) => void;
}) {
  const isEdit = Boolean(folder);
  const [name, setName] = useState(folder?.name ?? "");
  const [tactic, setTactic] = useState(folder?.mitre_tactic ?? defaultTactic);
  const [errors, setErrors] = useState<{ name?: string; tactic?: string }>({});
  const { data: tactics = [], isPending: tacticsPending } = useMitreTactics();
  const createFolder = useCreateCorrelationFolder();
  const updateFolder = useUpdateCorrelationFolder();
  const isSaving = createFolder.isPending || updateFolder.isPending;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    // Диалог — портал: React-событие submit иначе всплывёт до внешней формы, если она есть
    event.stopPropagation();
    const trimmed = name.trim();
    const next = {
      name: !trimmed ? "Укажите название папки" : trimmed.length > NAME_MAX ? `Не больше ${NAME_MAX} символов` : undefined,
      tactic: tactic ? undefined : "Выберите тактику MITRE",
    };
    setErrors(next);
    if (next.name || next.tactic) return;

    const data = { name: trimmed, mitre_tactic: tactic };
    const callbacks = {
      onSuccess: ({ folder: saved }: { folder: CorrelationFolder }) => {
        toast.success(isEdit ? `Папка «${saved.name}» сохранена` : `Папка «${saved.name}» создана`);
        onSaved?.(saved);
        onClose();
      },
      onError: (error: unknown) =>
        toast.error(
          getErrorMessage(
            error,
            `Не удалось ${isEdit ? "сохранить" : "создать"} папку: возможно, такая уже есть в этой тактике`,
          ),
        ),
    };
    if (folder) updateFolder.mutate({ folder_id: folder.folder_id, data }, callbacks);
    else createFolder.mutate(data, callbacks);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="space-y-1 pr-8">
        <DialogTitle className="text-ink">
          {isEdit ? "Редактирование папки" : "Новая папка правил корреляции"}
        </DialogTitle>
        <DialogDescription className="text-xs text-ink-muted">
          Название уникально внутри тактики MITRE.
        </DialogDescription>
      </div>

      <Field label="Тактика MITRE" required error={errors.tactic}>
        <SelectBox
          value={tactic}
          onChange={(value) => {
            setTactic(value);
            setErrors((current) => ({ ...current, tactic: undefined }));
          }}
          ariaLabel="Тактика MITRE"
          invalid={Boolean(errors.tactic)}
          disabled={tacticsPending}
        >
          <option value="">{tacticsPending ? "Загрузка…" : "Выберите тактику"}</option>
          {tactics.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
          {tactic && !tacticsPending && !tactics.some((item) => item.value === tactic) && (
            <option value={tactic}>{tactic}</option>
          )}
        </SelectBox>
      </Field>

      <Field label="Название" required error={errors.name} counter={`${name.length} / ${NAME_MAX}`}>
        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: undefined }));
          }}
          placeholder="SSH-атаки на серверы"
          maxLength={NAME_MAX}
          autoFocus
          autoComplete="off"
          aria-invalid={Boolean(errors.name) || undefined}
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
