"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/shared/lib/errors";
import {
  createNormalizationField,
  deleteNormalizationField,
  normalizationProfileKeys,
  updateNormalizationField,
  type NormalizationFieldType,
} from "@/entities/normalization-profile";

// Каталог полей нормализации: POST/PUT/DELETE /normalization-profiles/fields.
// Обновлённый каталог сразу виден в сопоставлении полей профилей (общий ключ fields)

export function useCreateNormalizationField() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createNormalizationField,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: normalizationProfileKeys.fields() }),
  });
}

export function useUpdateNormalizationField() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ name, data }: { name: string; data: NormalizationFieldType }) =>
      updateNormalizationField(name, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: normalizationProfileKeys.fields() }),
  });
}

export function useDeleteNormalizationField() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (name: string) => deleteNormalizationField(name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: normalizationProfileKeys.fields() }),
  });

  /** Спрашивает подтверждение и удаляет поле */
  const confirmAndDelete = (field: Pick<NormalizationFieldType, "field" | "label">) => {
    if (!window.confirm(`Удалить поле нормализации «${field.label}» (${field.field})?`)) return;
    mutation.mutate(field.field, {
      onSuccess: () => toast.success(`Поле «${field.field}» удалено`),
      onError: (error) =>
        toast.error(getErrorMessage(error, "Не удалось удалить поле: встроенные поля удалять нельзя")),
    });
  };

  return { confirmAndDelete, isPending: mutation.isPending, deletingName: mutation.variables };
}
