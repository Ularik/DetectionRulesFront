"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Trash2, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { routes } from "@/shared/config";
import { toast } from "sonner";
import { useRule, useRuleFolderAssignments, type RuleType } from "@/entities/rule";
import { getErrorMessage } from "@/shared/lib/errors";
import { DeleteRulesDialog } from "@/features/rule-delete";
import { RuleFolderSelect, useAssignRuleFolder } from "@/features/rule-folder";
import {
  RuleForm,
  ruleFormDefaults,
  ruleToCopyValues,
  ruleToFormValues,
  type RuleFormTab,
} from "@/features/rule-upsert";
import { RuleHistory } from "./RuleHistory";

// Правая панель раздела «Правила обнаружения»: форма правила по макету public/images/detect-rules.jpeg

function PanelMessage({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="relative flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-6 py-14 text-center">
      <Link
        href={routes.rules}
        scroll={false}
        aria-label="Закрыть"
        className="absolute top-4 right-4 rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
      >
        <X className="size-5" />
      </Link>
      <p className="font-semibold text-ink">{title}</p>
      {children}
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-4 rounded-2xl border border-line bg-white p-5">
      <div className="h-6 w-48 rounded bg-line-muted" />
      <div className="h-8 w-full rounded bg-line-muted" />
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="h-9 w-full rounded bg-line-muted" />
      ))}
    </div>
  );
}

const isNotFound = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 404;

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

function RuleMeta({ rule }: { rule: RuleType }) {
  const created = formatDate(rule.created_at);
  const updated = formatDate(rule.updated_at);
  const parts = [
    created && `Создано ${created}${rule.created_by ? ` · ${rule.created_by}` : ""}`,
    updated && `Изменено ${updated}${rule.updated_by ? ` · ${rule.updated_by}` : ""}`,
  ].filter(Boolean);
  if (!parts.length) return null;
  return <p className="text-xs text-ink-muted">{parts.join("  ·  ")}</p>;
}

/** Папка правила в форме: выбор хранится до сохранения, перенос — PUT /detection-rule-folders/rules/{id} после него.
 * У существующего правила изменение считается от текущей папки, у нового — от «без папки» */
function useRuleFolder(ruleId?: string, suggestedFolderId?: string) {
  const { data: assignments } = useRuleFolderAssignments();
  const assign = useAssignRuleFolder();
  // Панель не перемонтируется при переходе к другому правилу — выбор привязан к ruleId
  const [choice, setChoice] = useState<{ ruleId?: string; folderId: string }>();

  const currentFolderId = ruleId
    ? (assignments?.find((item) => item.rule_id === ruleId)?.folder_id ?? "")
    : "";
  const value =
    choice && choice.ruleId === ruleId ? choice.folderId : ruleId ? currentFolderId : (suggestedFolderId ?? "");

  const commit = async (savedId: string) => {
    // У существующего правила не трогаем папку, пока привязки не загрузились
    const before = ruleId ? (assignments ? currentFolderId : value) : "";
    if (value === before) return;
    try {
      await assign.mutateAsync({ rule_id: savedId, folder_id: value || null });
    } catch (error) {
      toast.error(getErrorMessage(error, `Правило ${savedId} сохранено, но не перемещено в папку`));
    }
  };

  const field = (
    <RuleFolderSelect
      value={value}
      onChange={(folderId) => setChoice({ ruleId, folderId })}
      disabled={Boolean(ruleId) && !assignments}
    />
  );
  return { field, commit };
}

function DeleteRuleAction({ ruleId }: { ruleId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-sm font-medium text-red-600 hover:bg-red-50"
      >
        <Trash2 className="size-4" />
        Удалить
      </button>
      <DeleteRulesDialog
        ruleIds={[ruleId]}
        open={open}
        onOpenChange={setOpen}
        onDeleted={() => router.push(routes.rules, { scroll: false })}
      />
    </>
  );
}

export function RuleDetails({ ruleId, initialTab }: { ruleId: string; initialTab?: RuleFormTab }) {
  const { data: rule, isPending, error, refetch } = useRule(ruleId);
  const folder = useRuleFolder(ruleId);

  if (isPending) return <PanelSkeleton />;
  if (error || !rule) {
    return isNotFound(error) || !rule ? (
      <PanelMessage title={`Правило ${ruleId} не найдено`} />
    ) : (
      <PanelMessage title="Не удалось загрузить правило">
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Повторить попытку
        </Button>
      </PanelMessage>
    );
  }

  return (
    <RuleForm
      key={`${rule.rule_id}:${initialTab ?? "main"}`}
      mode="edit"
      defaultValues={ruleToFormValues(rule)}
      initialTab={initialTab}
      meta={<RuleMeta rule={rule} />}
      history={<RuleHistory ruleId={rule.rule_id} />}
      actions={<DeleteRuleAction ruleId={rule.rule_id} />}
      folderField={folder.field}
      onSaved={folder.commit}
    />
  );
}

/** Создание правила; copyFrom — «Копировать»: форма открывается с копией правила (и её папкой);
 * folderId — папка, выбранная в дереве списка */
export function RuleCreate({ copyFrom, folderId }: { copyFrom?: string; folderId?: string }) {
  const { data: source, isPending, error } = useRule(copyFrom ?? "");
  const { data: assignments } = useRuleFolderAssignments();
  const sourceFolderId = copyFrom ? assignments?.find((item) => item.rule_id === copyFrom)?.folder_id : undefined;
  const folder = useRuleFolder(undefined, sourceFolderId ?? folderId);

  if (!copyFrom) {
    return (
      <RuleForm
        key="new"
        mode="create"
        defaultValues={ruleFormDefaults}
        folderField={folder.field}
        onSaved={folder.commit}
      />
    );
  }
  if (isPending) return <PanelSkeleton />;
  if (error || !source) return <PanelMessage title={`Не удалось загрузить правило ${copyFrom} для копирования`} />;

  return (
    <RuleForm
      key={`copy:${copyFrom}`}
      mode="create"
      defaultValues={ruleToCopyValues(source)}
      folderField={folder.field}
      onSaved={folder.commit}
    />
  );
}
