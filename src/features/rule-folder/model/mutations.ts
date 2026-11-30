import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  assignRuleFolder,
  createRuleFolder,
  deleteRuleFolder,
  ruleKeys,
  updateRuleFolder,
  type RuleFolder,
  type RuleFolderAssignment,
} from "@/entities/rule";

/** POST /detection-rule-folders/ — новая папка (название уникально, иначе 409) */
export function useCreateRuleFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createRuleFolder,
    onSuccess: ({ folder }) => {
      queryClient.setQueryData<RuleFolder[]>(ruleKeys.folders(), (current) =>
        current && !current.some((item) => item.folder_id === folder.folder_id) ? [...current, folder] : current,
      );
      queryClient.invalidateQueries({ queryKey: ruleKeys.folders(), exact: true });
    },
  });
}

/** PUT /detection-rule-folders/{folder_id} — переименовать */
export function useUpdateRuleFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateRuleFolder,
    onSuccess: ({ folder }) => {
      queryClient.setQueryData<RuleFolder[]>(ruleKeys.folders(), (current) =>
        current?.map((item) => (item.folder_id === folder.folder_id ? folder : item)),
      );
      queryClient.invalidateQueries({ queryKey: ruleKeys.folders(), exact: true });
    },
  });
}

/** DELETE /detection-rule-folders/{folder_id} — удаляется только пустая папка (иначе 409) */
export function useDeleteRuleFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteRuleFolder,
    onSuccess: (_data, folderId) => {
      queryClient.setQueryData<RuleFolder[]>(ruleKeys.folders(), (current) =>
        current?.filter((item) => item.folder_id !== folderId),
      );
      // Привязки тоже под ключом folders()
      queryClient.invalidateQueries({ queryKey: ruleKeys.folders() });
    },
  });
}

/** PUT /detection-rule-folders/rules/{rule_id} — положить правило в папку; folder_id: null — убрать из папки */
export function useAssignRuleFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: assignRuleFolder,
    onSuccess: (_data, { rule_id, folder_id }) => {
      queryClient.setQueryData<RuleFolderAssignment[]>(
        ruleKeys.folderAssignments(),
        (current) =>
          current && [
            ...current.filter((item) => item.rule_id !== rule_id),
            ...(folder_id ? [{ rule_id, folder_id }] : []),
          ],
      );
    },
  });
}
