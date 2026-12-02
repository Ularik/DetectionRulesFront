import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createRule, ruleKeys, type RuleCreateUpdateType } from "@/entities/rule";
import { auditKeys } from "@/entities/audit";
import { useEditorRole } from "./useEditorRole";

export function useCreateRule() {
  const queryClient = useQueryClient();
  const role = useEditorRole();
  return useMutation({
    mutationFn: (data: RuleCreateUpdateType) => createRule({ data, role }),
    onSuccess: (createdRule, { rule_id }) => {
      // Схема ответа POST не описана: в кэш кладём только правило, затем перечитываем его через GET
      if (createdRule?.rule_id === rule_id) {
        queryClient.setQueryData(ruleKeys.detail(rule_id), createdRule);
      }
      queryClient.invalidateQueries({ queryKey: ruleKeys.detail(rule_id) });
      queryClient.invalidateQueries({ queryKey: ruleKeys.lists() });
      queryClient.invalidateQueries({ queryKey: auditKeys.all });
    },
  });
}
