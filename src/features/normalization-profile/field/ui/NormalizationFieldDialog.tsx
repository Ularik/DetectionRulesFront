"use client";

import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { ChipsInput, Field, SelectBox, Toggle, controlClass, textareaClass } from "@/shared/ui/form";
import { getErrorMessage } from "@/shared/lib/errors";
import type {
  NormalizationFieldCategory,
  NormalizationFieldType,
} from "@/entities/normalization-profile";
import { useCreateNormalizationField, useUpdateNormalizationField } from "../model/mutations";

/** Категория по умолчанию у backend (NormalizationFieldSchema.category) */
export const CUSTOM_FIELD_CATEGORY: NormalizationFieldCategory = {
  id: "custom",
  label: "Пользовательские",
};

const BASE_TYPES = ["string", "int", "float", "bool", "ip", "datetime", "list"];

const emptyField: NormalizationFieldType = {
  field: "",
  label: "",
  category: CUSTOM_FIELD_CATEGORY.id,
  type: "string",
  required: false,
  description: "",
  example_source_fields: [],
};

type Errors = Partial<Record<"field" | "label" | "type", string>>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Поле для редактирования; без него — создание */
  field?: NormalizationFieldType | null;
  categories: readonly NormalizationFieldCategory[];
  /** Типы, уже встречающиеся в каталоге, — подсказки для поля «Тип» */
  knownTypes?: readonly string[];
  /** Имена полей каталога — для проверки дубля при создании */
  existingNames?: readonly string[];
};

// Добавление и изменение поля каталога нормализации (NormalizationFieldSchema)
export function NormalizationFieldDialog({ open, onOpenChange, field, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto bg-white sm:max-w-2xl">
        {/* key сбрасывает форму при открытии для другого поля */}
        {open && (
          <FieldForm
            key={field?.field ?? "new"}
            field={field}
            onDone={() => onOpenChange(false)}
            {...rest}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function FieldForm({
  field,
  categories,
  knownTypes = [],
  existingNames = [],
  onDone,
}: Omit<Props, "open" | "onOpenChange"> & { onDone: () => void }) {
  const typesListId = useId();
  const isEdit = Boolean(field);
  const [values, setValues] = useState<NormalizationFieldType>(() => ({ ...emptyField, ...field }));
  const [errors, setErrors] = useState<Errors>({});
  const createField = useCreateNormalizationField();
  const updateField = useUpdateNormalizationField();
  const isPending = createField.isPending || updateField.isPending;

  const categoryOptions = [
    ...categories,
    ...(categories.some((item) => item.id === CUSTOM_FIELD_CATEGORY.id) ? [] : [CUSTOM_FIELD_CATEGORY]),
    // Категория поля, которой нет в списке, — чтобы значение не потерялось
    ...(values.category && ![...categories, CUSTOM_FIELD_CATEGORY].some((item) => item.id === values.category)
      ? [{ id: values.category, label: values.category }]
      : []),
  ];
  const typeSuggestions = [...new Set([...BASE_TYPES, ...knownTypes])].sort();

  const set = <K extends keyof NormalizationFieldType>(key: K, value: NormalizationFieldType[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    const name = values.field.trim();
    if (!name) next.field = "Укажите имя поля";
    else if (/\s/.test(name)) next.field = "Имя поля не должно содержать пробелов";
    else if (!isEdit && existingNames.includes(name)) next.field = "Такое поле уже есть в каталоге";
    if (!values.label.trim()) next.label = "Укажите название";
    if (!values.type.trim()) next.type = "Укажите тип";
    return next;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const payload: NormalizationFieldType = {
      ...values,
      field: values.field.trim(),
      label: values.label.trim(),
      type: values.type.trim(),
      description: values.description.trim(),
    };
    const callbacks = {
      onSuccess: () => {
        toast.success(isEdit ? `Поле «${payload.field}» сохранено` : `Поле «${payload.field}» добавлено`);
        onDone();
      },
      onError: (error: unknown) => {
        toast.error(
          getErrorMessage(
            error,
            isEdit ? "Не удалось изменить поле: встроенные поля менять нельзя" : "Не удалось добавить поле",
          ),
        );
      },
    };

    if (field) updateField.mutate({ name: field.field, data: payload }, callbacks);
    else createField.mutate(payload, callbacks);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div className="space-y-1 pr-8">
        <DialogTitle className="text-ink">
          {isEdit ? "Изменить поле нормализации" : "Новое поле нормализации"}
        </DialogTitle>
        <DialogDescription className="text-ink-muted">
          {isEdit
            ? "Имя поля изменить нельзя — меняются остальные параметры."
            : "Поле сразу станет доступно в сопоставлении полей профилей нормализации."}
        </DialogDescription>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Имя поля" required error={errors.field}>
          <input
            value={values.field}
            onChange={(event) => set("field", event.target.value)}
            disabled={isEdit}
            placeholder="timestamp"
            aria-invalid={Boolean(errors.field) || undefined}
            className={`${controlClass} font-mono`}
          />
        </Field>
        <Field label="Название" required error={errors.label}>
          <input
            value={values.label}
            onChange={(event) => set("label", event.target.value)}
            placeholder="Время"
            aria-invalid={Boolean(errors.label) || undefined}
            className={controlClass}
          />
        </Field>

        <Field label="Категория">
          <SelectBox
            value={values.category}
            onChange={(value) => set("category", value)}
            ariaLabel="Категория"
          >
            {categoryOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </SelectBox>
        </Field>
        <Field label="Тип" required hint="string, ip, int, datetime…" error={errors.type}>
          <input
            value={values.type}
            onChange={(event) => set("type", event.target.value)}
            list={typesListId}
            placeholder="string"
            aria-invalid={Boolean(errors.type) || undefined}
            className={`${controlClass} font-mono`}
          />
          <datalist id={typesListId}>
            {typeSuggestions.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
        </Field>

        <Field
          label="Типичные поля источника"
          hint="Enter или запятая — добавить"
          className="sm:col-span-2"
        >
          <ChipsInput
            values={values.example_source_fields}
            onChange={(items) => set("example_source_fields", items)}
            placeholder="tunnel_id, vpn.tunnel"
            mono
          />
        </Field>
        <Field label="Описание" className="sm:col-span-2">
          <textarea
            value={values.description}
            onChange={(event) => set("description", event.target.value)}
            rows={3}
            className={textareaClass}
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-muted pt-4">
        <Toggle
          checked={values.required}
          onChange={(required) => set("required", required)}
          label="Обязательное поле"
        />
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onDone} disabled={isPending}>
            Отмена
          </Button>
          <Button type="submit" disabled={isPending} className="bg-brand-light hover:bg-brand">
            {isPending ? "Сохранение..." : isEdit ? "Сохранить" : "Добавить поле"}
          </Button>
        </div>
      </div>
    </form>
  );
}
