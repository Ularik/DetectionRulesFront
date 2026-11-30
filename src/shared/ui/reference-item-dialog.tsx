"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { Field, controlClass, textareaClass } from "@/shared/ui/form";

// Окно добавления/изменения значения справочника «value + label + описание»
// (макеты public/images/scenarion-types.jpeg и attack-types-privilage-categories.jpeg).
// Запрос, тосты и кэш — у вызывающей feature: onSubmit возвращает Promise, окно закрывается при успехе.

const VALUE_PATTERN = /^[a-z0-9_]+$/;

export interface ReferenceItemValues {
  value: string;
  label: string;
  description: string;
}

type Errors = Partial<Record<"value" | "label", string>>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  /** Значение для редактирования: value менять нельзя */
  initial?: Partial<ReferenceItemValues> & { value: string };
  /** Значения, которые уже есть в справочнике (проверка дубликатов при создании) */
  existingValues?: readonly string[];
  placeholders?: Partial<ReferenceItemValues>;
  submitLabel?: string;
  pending?: boolean;
  onSubmit: (values: ReferenceItemValues) => Promise<unknown>;
};

export function ReferenceItemDialog({ open, onOpenChange, ...props }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white sm:max-w-md">
        {/* Форма монтируется заново при каждом открытии — поля берутся из initial */}
        {open && <ReferenceItemForm {...props} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ReferenceItemForm({
  title,
  description,
  initial,
  existingValues = [],
  placeholders,
  submitLabel,
  pending,
  onSubmit,
  onClose,
}: Omit<Props, "open" | "onOpenChange"> & { onClose: () => void }) {
  const isEdit = Boolean(initial);
  const [values, setValues] = useState<ReferenceItemValues>({
    value: initial?.value ?? "",
    label: initial?.label ?? "",
    description: initial?.description ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});

  const set = (key: keyof ReferenceItemValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    const value = values.value.trim();
    if (!isEdit) {
      if (!value) next.value = "Укажите технический ID";
      else if (!VALUE_PATTERN.test(value)) next.value = "Только строчные буквы, цифры и «_»";
      else if (existingValues.includes(value)) next.value = "Такое значение уже есть в справочнике";
    }
    if (!values.label.trim()) next.label = "Укажите название";
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    // Диалог рендерится порталом, но React-события всплывают по дереву компонентов —
    // без этого submit дошёл бы до внешней формы (например, формы правила)
    event.stopPropagation();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    try {
      await onSubmit({
        value: values.value.trim(),
        label: values.label.trim(),
        description: values.description.trim(),
      });
      onClose();
    } catch {
      // Ошибку показывает вызывающая сторона; окно остаётся открытым
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="space-y-1 pr-8">
        <DialogTitle className="text-ink">{title}</DialogTitle>
        {description && (
          <DialogDescription className="text-xs text-ink-muted">{description}</DialogDescription>
        )}
      </div>

      <Field label="Технический ID (value)" required={!isEdit} error={errors.value}>
        <input
          value={values.value}
          onChange={(event) => set("value", event.target.value)}
          placeholder={placeholders?.value}
          disabled={isEdit}
          autoFocus={!isEdit}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(errors.value) || undefined}
          className={controlClass}
        />
        {!errors.value && (
          <p className="text-[11px] text-ink-muted">
            {isEdit
              ? "Технический ID изменить нельзя"
              : `Только строчные буквы, цифры и «_»${placeholders?.value ? `. Например: ${placeholders.value}` : ""}`}
          </p>
        )}
      </Field>

      <Field label="Название (label)" required error={errors.label}>
        <input
          value={values.label}
          onChange={(event) => set("label", event.target.value)}
          placeholder={placeholders?.label}
          autoFocus={isEdit}
          autoComplete="off"
          aria-invalid={Boolean(errors.label) || undefined}
          className={controlClass}
        />
      </Field>

      <Field label="Описание">
        <textarea
          value={values.description}
          onChange={(event) => set("description", event.target.value)}
          rows={2}
          placeholder={placeholders?.description}
          className={textareaClass}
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
          disabled={pending}
          className="inline-flex h-10 items-center rounded-lg bg-brand-light px-5 text-sm font-semibold text-white hover:bg-brand disabled:opacity-60"
        >
          {pending ? "Сохранение..." : submitLabel ?? (isEdit ? "Сохранить" : "Создать")}
        </button>
      </div>
    </form>
  );
}
