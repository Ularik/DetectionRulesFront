"use client";

import { useState } from "react";
import {
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  Inbox,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { SelectPill } from "./select-pill";

// Дерево папок слева от таблицы правил: «Все правила», «Без папки», затем папки —
// плоским списком или по группам (например, по тактикам MITRE). Выбор узла фильтрует таблицу,
// создание / правка / удаление папок — через колбэки. FolderTreeRail — свёрнутая панель

export type FolderTreeFilter =
  | { kind: "all" }
  | { kind: "none" }
  | { kind: "group"; key: string }
  | { kind: "folder"; id: string };

export type FolderTreeItem = { id: string; name: string; count: number };

export type FolderTreeGroup = { key: string; label: string; count: number; folders: FolderTreeItem[] };

type Props = {
  /** Папки по группам; если не передано — плоский список folders */
  groups?: FolderTreeGroup[];
  folders?: FolderTreeItem[];
  total: number;
  withoutFolder: number;
  filter: FolderTreeFilter;
  onFilterChange: (filter: FolderTreeFilter) => void;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  /** groupKey — создать папку сразу в группе */
  onCreate: (groupKey?: string) => void;
  onEdit: (folderId: string) => void;
  onDelete: (folderId: string) => void;
  onCollapse: () => void;
  /** Подсказка в пустом дереве */
  emptyHint?: string;
};

const rowClass =
  "group flex min-h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-[13px] transition-colors";
const activeRowClass = "bg-[#eef5ff] font-semibold text-[#0b4f94]";
const idleRowClass = "text-ink hover:bg-surface-muted";
const rowActionClass =
  "flex size-6 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-white hover:text-ink";
const headerButtonClass =
  "flex size-8 items-center justify-center rounded-lg transition-colors";

function Count({ value }: { value: number }) {
  return <span className="ml-auto shrink-0 text-xs font-normal text-ink-muted tabular-nums">{value}</span>;
}

function RootRow({
  icon: Icon,
  label,
  count,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active || undefined}
      className={cn(rowClass, active ? activeRowClass : idleRowClass)}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{label}</span>
      <Count value={count} />
    </button>
  );
}

function FolderRow({
  folder,
  active,
  onSelect,
  onEdit,
  onDelete,
}: {
  folder: FolderTreeItem;
  active: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const FolderIcon = active ? FolderOpen : Folder;
  return (
    <div className={cn(rowClass, "pr-1", active ? activeRowClass : idleRowClass)}>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active || undefined}
        className="flex min-h-8 min-w-0 flex-1 items-center gap-2 text-left"
      >
        <FolderIcon aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 truncate" title={folder.name}>
          {folder.name}
        </span>
      </button>
      <span className="flex shrink-0 items-center opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
        <button
          type="button"
          onClick={onEdit}
          title="Переименовать"
          aria-label={`Переименовать папку ${folder.name}`}
          className={rowActionClass}
        >
          <Pencil className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title={folder.count > 0 ? "Сначала переместите правила из папки" : "Удалить папку"}
          aria-label={`Удалить папку ${folder.name}`}
          className={cn(rowActionClass, "hover:text-red-600")}
        >
          <Trash2 className="size-3.5" />
        </button>
      </span>
      <Count value={folder.count} />
    </div>
  );
}

export function FolderTree({
  groups,
  folders = [],
  total,
  withoutFolder,
  filter,
  onFilterChange,
  loading,
  error,
  onRetry,
  onCreate,
  onEdit,
  onDelete,
  onCollapse,
  emptyHint = "Папок пока нет. Папки помогают группировать правила.",
}: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const isEmpty = groups ? groups.length === 0 : folders.length === 0;

  const toggle = (key: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const folderRow = (folder: FolderTreeItem) => (
    <li key={folder.id}>
      <FolderRow
        folder={folder}
        active={filter.kind === "folder" && filter.id === folder.id}
        onSelect={() => onFilterChange({ kind: "folder", id: folder.id })}
        onEdit={() => onEdit(folder.id)}
        onDelete={() => onDelete(folder.id)}
      />
    </li>
  );

  return (
    <nav aria-label="Папки правил" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3">
      <header className="flex items-center gap-2 px-1">
        <h2 className="flex-1 text-sm font-semibold text-ink">Папки</h2>
        <button
          type="button"
          onClick={() => onCreate()}
          title="Создать папку"
          aria-label="Создать папку"
          className={cn(headerButtonClass, "border border-brand-light/50 text-brand-light hover:bg-[#eef5ff]")}
        >
          <FolderPlus className="size-4" />
        </button>
        <button
          type="button"
          onClick={onCollapse}
          title="Свернуть панель папок"
          aria-label="Свернуть панель папок"
          className={cn(headerButtonClass, "text-ink-muted hover:bg-surface-muted hover:text-ink")}
        >
          <PanelLeftClose className="size-4" />
        </button>
      </header>

      <div className="flex flex-col gap-0.5">
        <RootRow
          icon={Layers}
          label="Все правила"
          count={total}
          active={filter.kind === "all"}
          onClick={() => onFilterChange({ kind: "all" })}
        />
        <RootRow
          icon={Inbox}
          label="Без папки"
          count={withoutFolder}
          active={filter.kind === "none"}
          onClick={() => onFilterChange({ kind: "none" })}
        />
      </div>

      <div className="h-px bg-line-muted" />

      {loading ? (
        <div className="flex animate-pulse flex-col gap-2 px-1">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-6 rounded bg-line-muted" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-start gap-1 px-2 text-xs text-ink-muted">
          Не удалось загрузить папки
          <button type="button" onClick={onRetry} className="font-medium text-brand-light hover:underline">
            Повторить
          </button>
        </div>
      ) : isEmpty ? (
        <div className="flex flex-col items-start gap-2 px-2 py-1 text-xs text-ink-muted">
          {emptyHint}
          <button
            type="button"
            onClick={() => onCreate()}
            className="inline-flex items-center gap-1 font-medium text-brand-light hover:underline"
          >
            <Plus className="size-3.5" /> Создать папку
          </button>
        </div>
      ) : groups ? (
        <ul className="flex flex-col gap-1">
          {groups.map((group) => {
            const isCollapsed = collapsed.has(group.key);
            const groupActive = filter.kind === "group" && filter.key === group.key;
            return (
              <li key={group.key} className="flex flex-col gap-0.5">
                <div className={cn(rowClass, "pl-0.5", groupActive ? activeRowClass : idleRowClass)}>
                  <button
                    type="button"
                    onClick={() => toggle(group.key)}
                    aria-expanded={!isCollapsed}
                    aria-label={`${isCollapsed ? "Развернуть" : "Свернуть"} группу ${group.label}`}
                    className="flex size-6 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-white"
                  >
                    <ChevronRight
                      aria-hidden
                      className={cn("size-4 transition-transform", !isCollapsed && "rotate-90")}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ kind: "group", key: group.key })}
                    aria-current={groupActive || undefined}
                    title={`Все правила группы ${group.label}`}
                    className="flex min-h-8 min-w-0 flex-1 items-center gap-2 text-left text-xs font-semibold tracking-wide uppercase"
                  >
                    <span className="min-w-0 truncate">{group.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCreate(group.key)}
                    title={`Новая папка в группе ${group.label}`}
                    aria-label={`Новая папка в группе ${group.label}`}
                    className={cn(rowActionClass, "opacity-0 group-hover:opacity-100 focus-visible:opacity-100")}
                  >
                    <Plus className="size-3.5" />
                  </button>
                  <Count value={group.count} />
                </div>
                {!isCollapsed && <ul className="flex flex-col gap-0.5 pl-5">{group.folders.map(folderRow)}</ul>}
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="flex flex-col gap-0.5">{folders.map(folderRow)}</ul>
      )}
    </nav>
  );
}

/** Свёрнутая панель папок: кнопка «Развернуть» и выбранный узел дерева */
export function FolderTreeRail({
  activeLabel,
  onExpand,
}: {
  /** Название выбранного узла; не передаётся, когда выбраны «Все правила» */
  activeLabel?: string;
  onExpand: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white py-3">
      <button
        type="button"
        onClick={onExpand}
        title="Развернуть панель папок"
        aria-label="Развернуть панель папок"
        className={cn(headerButtonClass, "text-ink-muted hover:bg-surface-muted hover:text-ink")}
      >
        <PanelLeftOpen className="size-4" />
      </button>
      <button
        type="button"
        onClick={onExpand}
        title={activeLabel ? `Папки · ${activeLabel}` : "Папки"}
        className={cn(
          "flex max-h-64 items-center gap-2 rounded-lg px-1.5 py-2 text-[13px] font-medium [writing-mode:vertical-rl] transition-colors",
          activeLabel ? "bg-[#eef5ff] text-[#0b4f94]" : "text-ink-muted hover:bg-surface-muted hover:text-ink",
        )}
      >
        <Folder aria-hidden className="size-4 shrink-0" />
        <span className="truncate">{activeLabel ?? "Папки"}</span>
      </button>
    </div>
  );
}

/** Подпись выбранного узла (для свёрнутой панели и фильтра «Папка»); undefined — «Все правила» */
export function folderFilterLabel(
  filter: FolderTreeFilter,
  { groups, folders }: { groups?: FolderTreeGroup[]; folders?: FolderTreeItem[] },
) {
  switch (filter.kind) {
    case "all":
      return undefined;
    case "none":
      return "Без папки";
    case "group":
      return groups?.find((group) => group.key === filter.key)?.label ?? filter.key;
    case "folder": {
      const all = groups ? groups.flatMap((group) => group.folders) : (folders ?? []);
      return all.find((folder) => folder.id === filter.id)?.name ?? "—";
    }
  }
}

// Значение фильтра «Папка» в select (когда дерево скрыто или свёрнуто)
export const encodeFolderFilter = (filter: FolderTreeFilter) =>
  filter.kind === "group"
    ? `group:${filter.key}`
    : filter.kind === "folder"
      ? `folder:${filter.id}`
      : filter.kind === "none"
        ? "none"
        : "";

export function decodeFolderFilter(value: string): FolderTreeFilter {
  if (value.startsWith("group:")) return { kind: "group", key: value.slice(6) };
  if (value.startsWith("folder:")) return { kind: "folder", id: value.slice(7) };
  return value === "none" ? { kind: "none" } : { kind: "all" };
}

/** Подходит ли правило под фильтр; folder — папка правила (groupKey — её группа) */
export function matchesFolderFilter(
  filter: FolderTreeFilter,
  folder: { id: string; groupKey?: string } | undefined,
) {
  switch (filter.kind) {
    case "all":
      return true;
    case "none":
      return !folder;
    case "group":
      return folder?.groupKey === filter.key;
    case "folder":
      return folder?.id === filter.id;
  }
}

/** Фильтр «Папка» в строке фильтров — замена дерева, когда оно скрыто или свёрнуто */
export function FolderFilterPill({
  filter,
  onChange,
  groups,
  folders,
  className,
}: {
  filter: FolderTreeFilter;
  onChange: (filter: FolderTreeFilter) => void;
  groups?: FolderTreeGroup[];
  folders?: FolderTreeItem[];
  className?: string;
}) {
  return (
    <div className={className}>
      <SelectPill
        label="Папка"
        icon={<Folder aria-hidden className="size-4 text-ink-muted" />}
        value={encodeFolderFilter(filter)}
        display={folderFilterLabel(filter, { groups, folders }) ?? "Все"}
        onChange={(value: string) => onChange(decodeFolderFilter(value))}
      >
        <option value="">Все</option>
        <option value="none">Без папки</option>
        {groups
          ? groups.map((group) => (
              <optgroup key={group.key} label={group.label}>
                <option value={`group:${group.key}`}>Все папки группы</option>
                {group.folders.map((folder) => (
                  <option key={folder.id} value={`folder:${folder.id}`}>
                    {folder.name}
                  </option>
                ))}
              </optgroup>
            ))
          : folders?.map((folder) => (
              <option key={folder.id} value={`folder:${folder.id}`}>
                {folder.name}
              </option>
            ))}
      </SelectPill>
    </div>
  );
}
