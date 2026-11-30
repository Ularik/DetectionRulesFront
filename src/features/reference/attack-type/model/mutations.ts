"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/shared/lib/errors";
import { attackTypeKeys, createAttackType, deleteAttackType, updateAttackType } from "@/entities/attack-type";

// Справочник: POST/PUT/DELETE /attack-types. Системные значения backend менять и удалять не даёт (403)

export function useCreateAttackType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAttackType,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attackTypeKeys.list() }),
  });
}

export function useUpdateAttackType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAttackType,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attackTypeKeys.list() }),
  });
}

type Target = { value: string; label: string };

/** Удаление одного или нескольких значений (массовой ручки нет — DELETE по одному) */
export function useDeleteAttackTypes() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (values: string[]) => {
      const results = await Promise.allSettled(values.map((value) => deleteAttackType(value)));
      const failed = results.filter((result) => result.status === "rejected");
      if (failed.length === values.length) throw failed[0].reason;
      return { deleted: values.length - failed.length, failed: failed.length };
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: attackTypeKeys.list() }),
  });

  /** Спрашивает подтверждение и удаляет; onSuccess — например, сбросить выделение */
  const confirmAndDelete = (items: Target[], onSuccess?: () => void) => {
    if (!items.length) return;
    const question =
      items.length === 1
        ? `Удалить тип атаки «${items[0].label}» (${items[0].value})?`
        : `Удалить выбранные значения (${items.length})?`;
    if (!window.confirm(question)) return;

    mutation.mutate(
      items.map((item) => item.value),
      {
        onSuccess: ({ deleted, failed }) => {
          if (failed) toast.warning(`Удалено: ${deleted}, не удалось удалить (системные?): ${failed}`);
          else toast.success(deleted === 1 ? "Значение удалено" : `Удалено значений: ${deleted}`);
          onSuccess?.();
        },
        onError: (error) => {
          toast.error(getErrorMessage(error, "Не удалось удалить тип атаки: системные значения удалять нельзя"));
        },
      },
    );
  };

  return { confirmAndDelete, isPending: mutation.isPending };
}
