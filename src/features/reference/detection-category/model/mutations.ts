"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createDetectionCategory, ruleKeys } from "@/entities/rule";

/** POST /rules/enums/detection-categories — изменения и удаления категорий backend не поддерживает */
export function useCreateDetectionCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createDetectionCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ruleKeys.categories() }),
  });
}
