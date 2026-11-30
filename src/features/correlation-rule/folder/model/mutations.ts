import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  assignCorrelationRuleFolder,
  correlationRuleKeys,
  createCorrelationFolder,
  deleteCorrelationFolder,
  updateCorrelationFolder,
  type CorrelationFolder,
  type CorrelationFolderAssignment,
} from "@/entities/correlation-rule";

/** POST /correlation-folders/ — новая папка (название уникально внутри тактики, иначе 409) */
export function useCreateCorrelationFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCorrelationFolder,
    onSuccess: ({ folder }) => {
      queryClient.setQueryData<CorrelationFolder[]>(correlationRuleKeys.folders(), (current) =>
        current && !current.some((item) => item.folder_id === folder.folder_id) ? [...current, folder] : current,
      );
      queryClient.invalidateQueries({ queryKey: correlationRuleKeys.folders(), exact: true });
    },
  });
}

/** PUT /correlation-folders/{folder_id} — переименовать или сменить тактику */
export function useUpdateCorrelationFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCorrelationFolder,
    onSuccess: ({ folder }) => {
      queryClient.setQueryData<CorrelationFolder[]>(correlationRuleKeys.folders(), (current) =>
        current?.map((item) => (item.folder_id === folder.folder_id ? folder : item)),
      );
      queryClient.invalidateQueries({ queryKey: correlationRuleKeys.folders(), exact: true });
    },
  });
}

/** DELETE /correlation-folders/{folder_id} — удаляется только пустая папка (иначе 409) */
export function useDeleteCorrelationFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCorrelationFolder,
    onSuccess: (_data, folderId) => {
      queryClient.setQueryData<CorrelationFolder[]>(correlationRuleKeys.folders(), (current) =>
        current?.filter((item) => item.folder_id !== folderId),
      );
      // Привязки тоже под ключом folders()
      queryClient.invalidateQueries({ queryKey: correlationRuleKeys.folders() });
    },
  });
}

/** PUT /correlation-folders/rules/{correlation_id} — положить правило в папку; folder_id: null — убрать из папки */
export function useAssignCorrelationRuleFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: assignCorrelationRuleFolder,
    onSuccess: (_data, { correlation_id, folder_id }) => {
      queryClient.setQueryData<CorrelationFolderAssignment[]>(
        correlationRuleKeys.folderAssignments(),
        (current) =>
          current && [
            ...current.filter((item) => item.correlation_id !== correlation_id),
            ...(folder_id ? [{ correlation_id, folder_id }] : []),
          ],
      );
    },
  });
}
