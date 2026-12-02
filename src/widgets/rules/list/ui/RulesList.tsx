"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  History,
  Activity,
  ChevronDown,
  CircleCheck,
  Copy,
  Folder,
  FolderInput,
  Grid2x2,
  Layers,
  MoreHorizontal,
  Play,
  Plus,
  Power,
  ShieldAlert,
  SlidersHorizontal,
  SquarePen,
  Trash2,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { PaginationControl } from "@/shared/ui/pagination";
import { ListSortControl } from "@/shared/ui/list-sort-control";
import { DEFAULT_LIST_SORT, type ListSortBy, type ListSortParams } from "@/shared/api";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { SelectPill } from "@/shared/ui/select-pill";
import { SearchInput } from "@/shared/ui/search-input";
import { PageHeader, pageStackClass } from "@/shared/ui/page-header";
import { cn } from "@/shared/lib/utils";
import { useStoredFlag } from "@/shared/lib/useStoredFlag";
import {
  FolderFilterPill,
  FolderTree,
  FolderTreeRail,
  folderFilterLabel,
  matchesFolderFilter,
  type FolderTreeFilter,
  type FolderTreeItem,
} from "@/shared/ui/folder-tree";
import { routes } from "@/shared/config";
import {
  RULE_SEVERITIES,
  RULE_SEVERITY_DOT,
  useAllRules,
  useDetectionCategories,
  useDetectionScopes,
  useRuleFolderAssignments,
  useRuleFolders,
  type RuleFolder,
  type RuleType,
  type SeverityHint,
} from "@/entities/rule";
import { useSetRuleStatus } from "@/features/rule-toggle-status";
import { DeleteRulesDialog } from "@/features/rule-delete";
import { AssignRuleFolderDialog, DeleteRuleFolderDialog, RuleFolderDialog } from "@/features/rule-folder";

// Вёрстка по макету «Правила обнаружения» (public/images/detect-rules.jpeg): поиск, фильтры, счётчики,
// панель действий над выбранными правилами и таблица; форма правила (detail) открывается справа.
// Слева — дерево папок (shared/ui/folder-tree), оно фильтрует таблицу; когда места нет — фильтр «Папка»

const ALL = "";
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

type StatusFilter = "" | "enabled" | "disabled";
type SortKey =
  | "created"
  | "rule_id"
  | "description"
  | "scope"
  | "category"
  | "severity"
  | "mitre"
  | "updated"
  | "status";
type Sort = { key: SortKey; direction: "asc" | "desc" };

// По дате создания и названию сортирует backend; остальные колонки досортировывают его порядок на клиенте
const SERVER_SORT_BY: Partial<Record<SortKey, ListSortBy>> = { created: "created_at", description: "name" };
type ClientSortKey = Exclude<SortKey, "created" | "description">;

const SEVERITY_RANK = Object.fromEntries(RULE_SEVERITIES.map((severity, index) => [severity, index]));

function formatDateTime(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

const lastChange = (rule: RuleType) => rule.updated_at ?? rule.created_at;

function matchesSearch(rule: RuleType, query: string, folderName?: string) {
  if (!query) return true;
  return [
    rule.rule_id,
    folderName,
    rule.description,
    rule.attack_type,
    rule.category,
    rule.pattern,
    ...rule.mitre_ids,
    ...rule.tags,
  ].some((value) => value?.toLowerCase().includes(query));
}

function sortValue(rule: RuleType, key: ClientSortKey): string | number {
  switch (key) {
    case "rule_id":
      return rule.rule_id;
    case "scope":
      return rule.scope ?? "";
    case "category":
      return rule.category ?? "";
    case "severity":
      return SEVERITY_RANK[rule.severity_hint] ?? -1;
    case "mitre":
      return rule.mitre_ids[0] ?? "";
    case "updated":
      return lastChange(rule) ?? "";
    case "status":
      return rule.enabled ? 1 : 0;
  }
}

const headClass = "px-2 py-3 text-left text-xs font-semibold whitespace-nowrap text-ink";
const cellClass = "px-2 py-3 text-[13px] text-ink align-middle";
const actionButtonClass =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[13px] font-medium text-ink transition-colors hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-50";
const iconButtonClass =
  "flex size-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-white hover:text-ink";
const menuItemClass =
  "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-ink hover:bg-surface-muted";

type Props = {
  /** rule_id открытого правила — строка подсвечивается */
  selectedId?: string | null;
  /** Форма правила — справа от таблицы */
  detail?: ReactNode;
};

export function RulesList({ selectedId, detail }: Props) {
  const router = useRouter();
  const [sort, setSort] = useState<Sort>({ key: "created", direction: "desc" });
  const [serverSort, setServerSort] = useState<ListSortParams>(DEFAULT_LIST_SORT);
  const { data, isPending, isError, refetch } = useAllRules(serverSort);
  const { data: scopes = [] } = useDetectionScopes();
  const { data: categories = [] } = useDetectionCategories();
  const setStatus = useSetRuleStatus({ silent: true });

  const [search, setSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState(ALL);
  const [categoryFilter, setCategoryFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [severityFilter, setSeverityFilter] = useState(ALL);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [deleteIds, setDeleteIds] = useState<string[]>([]);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [folderFilter, setFolderFilter] = useState<FolderTreeFilter>({ kind: "all" });
  // null — диалог закрыт, {} — новая папка, { folder } — переименование
  const [folderDialog, setFolderDialog] = useState<{ folder?: RuleFolder } | null>(null);
  const [deleteFolder, setDeleteFolder] = useState<RuleFolder | null>(null);
  const [assignIds, setAssignIds] = useState<string[]>([]);
  const [treeCollapsed, setTreeCollapsed] = useStoredFlag("rules:folder-tree-collapsed");

  const compact = Boolean(detail);
  const rules = useMemo(() => data?.items ?? [], [data]);

  const foldersQuery = useRuleFolders();
  const { data: assignments = [] } = useRuleFolderAssignments();
  const folders = useMemo(() => foldersQuery.data ?? [], [foldersQuery.data]);
  const folderById = useMemo(() => new Map(folders.map((folder) => [folder.folder_id, folder])), [folders]);
  // Привязки к удалённым папкам не учитываются — такое правило считается «без папки»
  const folderOfRule = useMemo(
    () =>
      new Map(
        assignments
          .filter((item) => item.folder_id && folderById.has(item.folder_id))
          .map((item) => [item.rule_id, folderById.get(item.folder_id!)!]),
      ),
    [assignments, folderById],
  );
  const { treeFolders, withoutFolder } = useMemo(() => {
    const counts = new Map<string, number>();
    let none = 0;
    for (const rule of rules) {
      const folder = folderOfRule.get(rule.rule_id);
      if (folder) counts.set(folder.folder_id, (counts.get(folder.folder_id) ?? 0) + 1);
      else none += 1;
    }
    const items: FolderTreeItem[] = [...folders]
      .sort((a, b) => a.name.localeCompare(b.name, "ru"))
      .map((folder) => ({ id: folder.folder_id, name: folder.name, count: counts.get(folder.folder_id) ?? 0 }));
    return { treeFolders: items, withoutFolder: none };
  }, [rules, folders, folderOfRule]);

  // Выбранная папка могла быть удалена — тогда фильтр сбрасывается
  const activeFolderFilter: FolderTreeFilter =
    folderFilter.kind === "folder" && foldersQuery.data && !folderById.has(folderFilter.id)
      ? { kind: "all" }
      : folderFilter;
  const scopeName = (value: string | null) =>
    value ? (scopes.find((item) => item.scope === value)?.name ?? value) : "—";
  const categoryName = (value: string) =>
    categories.find((item) => item.category === value)?.name ?? value;

  const scopeOptions = [...new Set([...scopes.map((item) => item.scope), ...rules.map((rule) => rule.scope ?? "")])].filter(Boolean);
  const categoryOptions = [
    ...new Set([...categories.map((item) => item.category), ...rules.map((rule) => rule.category ?? "")]),
  ].filter(Boolean);

  const query = search.trim().toLowerCase();
  const filtered = rules
    .filter((rule) => matchesSearch(rule, query, folderOfRule.get(rule.rule_id)?.name))
    .filter((rule) => {
      const folder = folderOfRule.get(rule.rule_id);
      return matchesFolderFilter(activeFolderFilter, folder && { id: folder.folder_id });
    })
    .filter((rule) => !scopeFilter || rule.scope === scopeFilter)
    .filter((rule) => !categoryFilter || rule.category === categoryFilter)
    .filter((rule) => !severityFilter || rule.severity_hint === severityFilter)
    .filter((rule) => {
      if (statusFilter === "enabled") return rule.enabled;
      if (statusFilter === "disabled") return !rule.enabled;
      return true;
    })
    .sort((a, b) => {
      if (SERVER_SORT_BY[sort.key]) return 0;
      const left = sortValue(a, sort.key as ClientSortKey);
      const right = sortValue(b, sort.key as ClientSortKey);
      const result =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right));
      return sort.direction === "asc" ? result : -result;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Выбор хранится по rule_id; удалённые правила из него выпадают сами
  const selectedRules = rules.filter((rule) => checked.has(rule.rule_id));
  const pageAllChecked = pageItems.length > 0 && pageItems.every((rule) => checked.has(rule.rule_id));
  const singleSelected = selectedRules.length === 1 ? selectedRules[0] : null;

  const stats = {
    total: rules.length,
    enabled: rules.filter((rule) => rule.enabled).length,
    disabled: rules.filter((rule) => !rule.enabled).length,
    critical: rules.filter((rule) => rule.severity_hint === "critical").length,
  };

  const withPageReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const toggleSort = (key: SortKey) => {
    const next: Sort =
      sort.key === key
        ? { key, direction: sort.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "created" ? "desc" : "asc" };
    setSort(next);
    const sortBy = SERVER_SORT_BY[key];
    if (sortBy) setServerSort({ sort_by: sortBy, sort_order: next.direction });
  };

  // Выбор в «Сортировать по» сбрасывает клиентскую сортировку по колонке
  const changeServerSort = (next: ListSortParams) => {
    setServerSort(next);
    setSort({ key: next.sort_by === "name" ? "description" : "created", direction: next.sort_order });
  };

  const toggleChecked = (ruleId: string) =>
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(ruleId)) next.delete(ruleId);
      else next.add(ruleId);
      return next;
    });

  const togglePage = () =>
    setChecked((current) => {
      const next = new Set(current);
      pageItems.forEach((rule) => (pageAllChecked ? next.delete(rule.rule_id) : next.add(rule.rule_id)));
      return next;
    });

  const bulkSetStatus = async (enabled: boolean) => {
    const targets = selectedRules.filter((rule) => rule.enabled !== enabled);
    if (!targets.length) {
      toast.info(enabled ? "Выбранные правила уже включены" : "Выбранные правила уже отключены");
      return;
    }
    setIsBulkUpdating(true);
    const results = await Promise.allSettled(
      targets.map((rule) => setStatus.mutateAsync({ rule_id: rule.rule_id, enabled })),
    );
    setIsBulkUpdating(false);
    const done = results.filter((result) => result.status === "fulfilled").length;
    if (done) toast.success(`${enabled ? "Включено" : "Отключено"} правил: ${done}`);
  };

  const filterLabel = (value: string, label: (value: string) => string) => (value ? label(value) : "Все");

  const columnCount = compact ? 7 : 11;

  const changeFolderFilter = (filter: FolderTreeFilter) => {
    setFolderFilter(filter);
    setPage(1);
  };

  const requestDeleteFolder = (folderId: string) => {
    const folder = folderById.get(folderId);
    if (!folder) return;
    const count = treeFolders.find((item) => item.id === folderId)?.count ?? 0;
    if (count > 0) {
      toast.info(`В папке «${folder.name}» правил: ${count}. Сначала переместите их в другую папку`);
      return;
    }
    setDeleteFolder(folder);
  };

  // Текущая папка выбранных правил, если она у всех одна — подставляется в диалог переноса
  const assignInitialFolder = (() => {
    const ids = new Set(assignIds.map((ruleId) => folderOfRule.get(ruleId)?.folder_id ?? ""));
    return ids.size === 1 ? [...ids][0] : undefined;
  })();

  const newRuleHref =
    activeFolderFilter.kind === "folder" ? routes.ruleNewInFolder(activeFolderFilter.id) : routes.ruleNew;

  // Дерево — колонка слева; при открытой форме справа ему хватает места только на 2xl.
  // Свёрнутое дерево фильтровать не даёт — тогда фильтр «Папка» показывается всегда
  const treeVisibleClass = detail ? "2xl:block" : "lg:block";
  const pillHiddenClass = treeCollapsed ? undefined : detail ? "2xl:hidden" : "lg:hidden";
  const treeColumn = treeCollapsed ? "48px" : "240px";
  const activeFolderLabel = folderFilterLabel(activeFolderFilter, { folders: treeFolders });

  return (
    <section className={pageStackClass}>
      <PageHeader
        title="Правила обнаружения"
        description="Настройка логики выявления угроз"
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={withPageReset(setSearch)}
          placeholder="Поиск по ID, названию, описанию, MITRE (например, T1059)"
          label="Поиск правил"
        />
        <Link
          href={newRuleHref}
          scroll={false}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-light px-4 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand"
        >
          <Plus className="size-4" />
          Создать правило
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SelectPill
          label="Scope"
          icon={<Layers aria-hidden className="size-4 text-ink-muted" />}
          value={scopeFilter}
          display={filterLabel(scopeFilter, scopeName)}
          onChange={withPageReset(setScopeFilter)}
        >
          <option value={ALL}>Все</option>
          {scopeOptions.map((scope) => (
            <option key={scope} value={scope}>
              {scopeName(scope)}
            </option>
          ))}
        </SelectPill>
        <SelectPill
          label="Категория"
          icon={<Grid2x2 aria-hidden className="size-4 text-ink-muted" />}
          value={categoryFilter}
          display={filterLabel(categoryFilter, categoryName)}
          onChange={withPageReset(setCategoryFilter)}
        >
          <option value={ALL}>Все</option>
          {categoryOptions.map((category) => (
            <option key={category} value={category}>
              {categoryName(category)}
            </option>
          ))}
        </SelectPill>
        <SelectPill
          label="Статус"
          icon={<Activity aria-hidden className="size-4 text-ink-muted" />}
          value={statusFilter}
          display={filterLabel(statusFilter, (value) => (value === "enabled" ? "Активен" : "Отключён"))}
          onChange={withPageReset((value: string) => setStatusFilter(value as StatusFilter))}
        >
          <option value="">Все</option>
          <option value="enabled">Активен</option>
          <option value="disabled">Отключён</option>
        </SelectPill>
        <SelectPill
          label="Severity"
          icon={<SlidersHorizontal aria-hidden className="size-4 text-ink-muted" />}
          value={severityFilter}
          display={filterLabel(severityFilter, (value) => value)}
          onChange={withPageReset(setSeverityFilter)}
        >
          <option value={ALL}>Все</option>
          {RULE_SEVERITIES.map((severity) => (
            <option key={severity} value={severity}>
              {severity}
            </option>
          ))}
        </SelectPill>
        <FolderFilterPill
          className={pillHiddenClass}
          filter={activeFolderFilter}
          onChange={changeFolderFilter}
          folders={treeFolders}
        />
        <ListSortControl value={serverSort} onChange={changeServerSort} />
      </div>

      <div
        className={cn(
          "grid items-start gap-5",
          detail
            ? "xl:grid-cols-[minmax(0,1fr)_minmax(440px,520px)] 2xl:grid-cols-[var(--tree-col)_minmax(0,1fr)_minmax(440px,520px)]"
            : "lg:grid-cols-[var(--tree-col)_minmax(0,1fr)]",
        )}
        style={{ "--tree-col": treeColumn } as CSSProperties}
      >
        <aside className={cn("hidden min-w-0 lg:sticky lg:top-5", treeVisibleClass)}>
          {treeCollapsed ? (
            <FolderTreeRail activeLabel={activeFolderLabel} onExpand={() => setTreeCollapsed(false)} />
          ) : (
            <FolderTree
              folders={treeFolders}
              total={rules.length}
              withoutFolder={withoutFolder}
              filter={activeFolderFilter}
              onFilterChange={changeFolderFilter}
              loading={foldersQuery.isPending}
              error={foldersQuery.isError}
              onRetry={() => foldersQuery.refetch()}
              onCreate={() => setFolderDialog({})}
              onEdit={(folderId) => setFolderDialog({ folder: folderById.get(folderId) })}
              onDelete={requestDeleteFolder}
              onCollapse={() => setTreeCollapsed(true)}
            />
          )}
        </aside>

        <div className={cn("flex min-w-0 flex-col gap-5", detail && "order-2 xl:order-1")}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={Layers} tone="blue" label="Всего правил" value={stats.total} loading={isPending} />
            <StatCard icon={CircleCheck} tone="green" label="Активные" value={stats.enabled} loading={isPending} />
            <StatCard icon={Power} tone="gray" label="Отключённые" value={stats.disabled} loading={isPending} />
            <StatCard icon={TriangleAlert} tone="amber" label="Critical" value={stats.critical} loading={isPending} />
          </div>

          {data && data.failed > 0 && (
            <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-500" />
              Сервер не смог отдать правил: {data.failed} из {data.total} (ошибка 500) — они не показаны в таблице.
            </p>
          )}

          {isError ? (
            <div className="space-y-3 rounded-2xl border border-line bg-white py-16 text-center">
              <p className="font-semibold text-ink">Не удалось загрузить правила обнаружения</p>
              <Button variant="outline" onClick={() => refetch()}>
                Повторить попытку
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.04)]">
              <div className="flex flex-wrap items-center gap-2 border-b border-line-muted px-4 py-3">
                <span className="mr-2 text-[13px] font-semibold text-brand-light">
                  Выбрано: {selectedRules.length}
                </span>
                <button
                  type="button"
                  disabled={!singleSelected}
                  title={singleSelected ? undefined : "Выберите одно правило"}
                  onClick={() => singleSelected && router.push(routes.ruleTest(singleSelected.rule_id), { scroll: false })}
                  className={actionButtonClass}
                >
                  <Play className="size-4" /> Тестировать
                </button>
                <button
                  type="button"
                  disabled={!selectedRules.length || isBulkUpdating}
                  onClick={() => bulkSetStatus(true)}
                  className={actionButtonClass}
                >
                  <Power className="size-4" /> Включить
                </button>
                <button
                  type="button"
                  disabled={!selectedRules.length || isBulkUpdating}
                  onClick={() => bulkSetStatus(false)}
                  className={actionButtonClass}
                >
                  <Power className="size-4" /> Отключить
                </button>
                <button
                  type="button"
                  disabled={!selectedRules.length}
                  onClick={() => setAssignIds(selectedRules.map((rule) => rule.rule_id))}
                  className={actionButtonClass}
                >
                  <FolderInput className="size-4" /> В папку
                </button>
                <button
                  type="button"
                  disabled={!selectedRules.length}
                  onClick={() => setDeleteIds(selectedRules.map((rule) => rule.rule_id))}
                  className={actionButtonClass}
                >
                  <Trash2 className="size-4" /> Удалить
                </button>
                <button
                  type="button"
                  disabled={!singleSelected}
                  title={singleSelected ? undefined : "Выберите одно правило"}
                  onClick={() => singleSelected && router.push(routes.ruleCopy(singleSelected.rule_id), { scroll: false })}
                  className={actionButtonClass}
                >
                  <Copy className="size-4" /> Копировать
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className={cn("w-full", compact ? "min-w-[640px]" : "min-w-[1040px]")}>
                  <thead className="border-b border-line-muted bg-surface-muted">
                    <tr>
                      <th className="w-10 py-3 pr-1 pl-4">
                        <input
                          type="checkbox"
                          checked={pageAllChecked}
                          onChange={togglePage}
                          aria-label="Выбрать все правила на странице"
                          className="size-4 accent-brand-light"
                        />
                      </th>
                      <SortHead sort={sort} onSort={toggleSort} sortKey="rule_id">Rule ID</SortHead>
                      <SortHead sort={sort} onSort={toggleSort} sortKey="description">Название</SortHead>
                      {!compact && <th className={headClass}>Папка</th>}
                      <SortHead sort={sort} onSort={toggleSort} sortKey="scope">Scope</SortHead>
                      {!compact && <SortHead sort={sort} onSort={toggleSort} sortKey="category">Категория</SortHead>}
                      <SortHead sort={sort} onSort={toggleSort} sortKey="severity">Severity</SortHead>
                      {!compact && <SortHead sort={sort} onSort={toggleSort} sortKey="mitre">MITRE</SortHead>}
                      {!compact && <SortHead sort={sort} onSort={toggleSort} sortKey="updated">Последнее изменение</SortHead>}
                      <SortHead sort={sort} onSort={toggleSort} sortKey="status">Статус</SortHead>
                      <th className={cn(headClass, "pr-4 text-center")}>Действия</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-muted">
                    {isPending ? (
                      Array.from({ length: 6 }).map((_, rowIndex) => (
                        <tr key={rowIndex} className="animate-pulse">
                          {Array.from({ length: columnCount }).map((__, cellIndex) => (
                            <td className="px-3 py-4" key={cellIndex}>
                              <div className="h-4 w-14 rounded bg-line-muted" />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : pageItems.length === 0 ? (
                      <tr>
                        <td colSpan={columnCount} className="px-4 py-14 text-center text-sm text-ink-muted">
                          <ShieldAlert className="mx-auto mb-2 h-8 w-8 text-line" />
                          {rules.length ? "По заданным условиям ничего не найдено" : "Правил пока нет"}
                        </td>
                      </tr>
                    ) : (
                      pageItems.map((rule) => {
                        const isSelected = rule.rule_id === selectedId;
                        const isChecked = checked.has(rule.rule_id);
                        const changedAt = formatDateTime(lastChange(rule));
                        return (
                          <tr
                            key={rule.rule_id}
                            aria-selected={isSelected || undefined}
                            onClick={() => router.push(routes.rule(rule.rule_id), { scroll: false })}
                            className={cn(
                              "cursor-pointer transition-colors",
                              isSelected
                                ? "bg-brand-soft/40"
                                : isChecked
                                  ? "bg-[#f2f9ff]"
                                  : "hover:bg-surface-muted",
                            )}
                          >
                            <td className="py-3 pr-1 pl-4" onClick={(event) => event.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleChecked(rule.rule_id)}
                                aria-label={`Выбрать правило ${rule.rule_id}`}
                                className="size-4 accent-brand-light"
                              />
                            </td>
                            <td className={cn(cellClass, "font-medium whitespace-nowrap")}>{rule.rule_id}</td>
                            <td className={cn(cellClass, "max-w-[240px]")}>
                              <span className="line-clamp-3 break-words" title={rule.description ?? undefined}>
                                {rule.description || "—"}
                              </span>
                            </td>
                            {!compact && (
                              <td className={cn(cellClass, "max-w-[160px]")}>
                                <FolderCell name={folderOfRule.get(rule.rule_id)?.name} />
                              </td>
                            )}
                            <td className={cn(cellClass, "whitespace-nowrap")}>
                              {(rule.scope ?? "—").toUpperCase()}
                            </td>
                            {!compact && (
                              <td className={cn(cellClass, "max-w-[140px] break-words")}>
                                {rule.category ? categoryName(rule.category) : "—"}
                              </td>
                            )}
                            <td className={cn(cellClass, "whitespace-nowrap")}>
                              <SeverityLabel severity={rule.severity_hint} />
                            </td>
                            {!compact && (
                              <td className={cellClass} onClick={(event) => event.stopPropagation()}>
                                <MitreChips ids={rule.mitre_ids} />
                              </td>
                            )}
                            {!compact && (
                              <td className={cn(cellClass, "whitespace-nowrap text-ink-muted")}>
                                {changedAt ?? "—"}
                              </td>
                            )}
                            <td className={cn(cellClass, "whitespace-nowrap")}>
                              <StatusPill enabled={rule.enabled} />
                            </td>
                            <td className={cn(cellClass, "pr-4")} onClick={(event) => event.stopPropagation()}>
                              <div className="flex items-center justify-center gap-0.5">
                                <Link
                                  href={routes.rule(rule.rule_id)}
                                  scroll={false}
                                  aria-label={`Редактировать правило ${rule.rule_id}`}
                                  className={iconButtonClass}
                                >
                                  <SquarePen className="size-4" />
                                </Link>
                                <Link
                                  href={routes.ruleTest(rule.rule_id)}
                                  scroll={false}
                                  aria-label={`Тестировать правило ${rule.rule_id}`}
                                  className={iconButtonClass}
                                >
                                  <Play className="size-4" />
                                </Link>
                                <RowMenu
                                  rule={rule}
                                  onToggle={() =>
                                    setStatus.mutate(
                                      { rule_id: rule.rule_id, enabled: !rule.enabled },
                                      {
                                        onSuccess: (updated) =>
                                          toast.success(
                                            `Правило ${updated.rule_id} ${updated.enabled ? "включено" : "отключено"}`,
                                          ),
                                      },
                                    )
                                  }
                                  onDelete={() => setDeleteIds([rule.rule_id])}
                                  onMove={() => setAssignIds([rule.rule_id])}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {filtered.length > 0 && (
                <PaginationControl
                  page={currentPage}
                  limit={pageSize}
                  total={filtered.length}
                  onPageChange={setPage}
                  onLimitChange={withPageReset(setPageSize)}
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                  isLoading={isPending}
                  itemsLabel="правил"
                  className="border-t border-line-muted bg-surface-muted px-4 py-3"
                />
              )}
            </div>
          )}
        </div>

        {detail && (
          <aside className="order-1 min-w-0 xl:sticky xl:top-5 xl:order-2 xl:max-h-[calc(100vh-40px)] xl:overflow-y-auto">
            {detail}
          </aside>
        )}
      </div>

      <DeleteRulesDialog
        ruleIds={deleteIds}
        open={deleteIds.length > 0}
        onOpenChange={(open) => !open && setDeleteIds([])}
        onDeleted={(deleted) => {
          setChecked((current) => {
            const next = new Set(current);
            deleted.forEach((ruleId) => next.delete(ruleId));
            return next;
          });
          if (selectedId && deleted.includes(selectedId)) router.push(routes.rules, { scroll: false });
        }}
      />

      <RuleFolderDialog
        open={folderDialog !== null}
        onOpenChange={(open) => !open && setFolderDialog(null)}
        folder={folderDialog?.folder}
        onSaved={(folder) => changeFolderFilter({ kind: "folder", id: folder.folder_id })}
      />
      <DeleteRuleFolderDialog
        folder={deleteFolder}
        onOpenChange={(open) => !open && setDeleteFolder(null)}
        onDeleted={(folderId) => {
          if (activeFolderFilter.kind === "folder" && activeFolderFilter.id === folderId) {
            changeFolderFilter({ kind: "all" });
          }
        }}
      />
      <AssignRuleFolderDialog
        ruleIds={assignIds}
        initialFolderId={assignInitialFolder}
        onOpenChange={(open) => !open && setAssignIds([])}
      />
    </section>
  );
}

function SortHead({
  sortKey,
  sort,
  onSort,
  children,
}: {
  sortKey: SortKey;
  sort: Sort;
  onSort: (key: SortKey) => void;
  children: ReactNode;
}) {
  const active = sort.key === sortKey;
  return (
    <th
      className={headClass}
      aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
    >
      <button type="button" onClick={() => onSort(sortKey)} className="inline-flex items-center gap-1">
        {children}
        <ChevronDown
          aria-hidden
          className={cn(
            "size-3.5 transition-transform",
            active ? "text-ink" : "text-ink-muted/60",
            active && sort.direction === "desc" && "rotate-180",
          )}
        />
      </button>
    </th>
  );
}

const STAT_TONES = {
  blue: "bg-[#eef5ff] text-[#2165aa]",
  green: "bg-emerald-50 text-emerald-600",
  gray: "bg-gray-100 text-gray-600",
  amber: "bg-amber-50 text-amber-500",
} as const;

function StatCard({
  icon: Icon,
  tone,
  label,
  value,
  loading,
}: {
  icon: LucideIcon;
  tone: keyof typeof STAT_TONES;
  label: string;
  value: number;
  loading: boolean;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-white px-5 py-4">
      <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", STAT_TONES[tone])}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[13px] text-ink-muted">{label}</p>
        <p className="text-2xl font-semibold text-ink">
          {loading ? "…" : value.toLocaleString("ru-RU")}
        </p>
      </div>
    </div>
  );
}

function SeverityLabel({ severity }: { severity: SeverityHint }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-2 rounded-full", RULE_SEVERITY_DOT[severity] ?? "bg-gray-400")} />
      {severity}
    </span>
  );
}

// Бейдж статуса — как в таблице «Источники» (SourceStatusBadge)
function StatusPill({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-[70px] justify-center rounded-[10px] px-2 text-xs leading-[18px] font-medium text-ink",
        enabled ? "bg-[#b7e9ba]" : "bg-[#fde2e2] text-red-700",
      )}
    >
      {enabled ? "Активен" : "Отключён"}
    </span>
  );
}

function MitreChips({ ids }: { ids: string[] }) {
  if (!ids.length) return <span className="text-ink-muted">—</span>;
  const [first, ...rest] = ids;
  return (
    <span className="inline-flex items-center gap-1" title={ids.join(", ")}>
      <Link
        href={routes.mitreTechnique(first)}
        className="rounded-md bg-[#e6f4ff] px-2 py-0.5 font-mono text-xs font-medium text-[#0965c5] hover:underline"
      >
        {first}
      </Link>
      {rest.length > 0 && <span className="text-xs text-ink-muted">+{rest.length}</span>}
    </span>
  );
}

function FolderCell({ name }: { name?: string }) {
  if (!name) return <span className="text-ink-muted">—</span>;
  return (
    <span className="flex items-center gap-1.5" title={name}>
      <Folder aria-hidden className="size-3.5 shrink-0 text-ink-muted" />
      <span className="line-clamp-2 break-words">{name}</span>
    </span>
  );
}

function RowMenu({
  rule,
  onToggle,
  onDelete,
  onMove,
}: {
  rule: RuleType;
  onToggle: () => void;
  onDelete: () => void;
  onMove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Действия с правилом ${rule.rule_id}`} className={iconButtonClass}>
          <MoreHorizontal className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 bg-white p-1">
        <Link href={routes.ruleCopy(rule.rule_id)} scroll={false} className={menuItemClass}>
          <Copy className="size-4" /> Копировать
        </Link>
        <Link href={routes.ruleHistory(rule.rule_id)} scroll={false} className={menuItemClass}>
          <History className="size-4" /> История изменений
        </Link>
        <button type="button" onClick={run(onMove)} className={menuItemClass}>
          <FolderInput className="size-4" /> Переместить в папку
        </button>
        <button type="button" onClick={run(onToggle)} className={menuItemClass}>
          <Power className="size-4" /> {rule.enabled ? "Отключить" : "Включить"}
        </button>
        <button type="button" onClick={run(onDelete)} className={cn(menuItemClass, "text-red-600")}>
          <Trash2 className="size-4" /> Удалить
        </button>
      </PopoverContent>
    </Popover>
  );
}
