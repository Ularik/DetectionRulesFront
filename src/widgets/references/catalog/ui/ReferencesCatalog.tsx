"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import {
  AttackTypeSourceBadge,
  isAttackTypeEditable,
  useAttackTypes,
  type AttackTypes,
} from "@/entities/attack-type";
import { useScenarioTypes, type SequenceValueType } from "@/entities/correlation-rule";
import { RULE_SEVERITY_DOT, useDetectionCategories, type DetectionCategory } from "@/entities/rule";
import { AttackTypeDialog, useDeleteAttackTypes } from "@/features/reference/attack-type";
import { DetectionCategoryDialog } from "@/features/reference/detection-category";
import { ScenarioTypeDialog, useDeleteScenarioTypes } from "@/features/reference/scenario-type";
import { cn } from "@/shared/lib/utils";
import { PageHeader, pageStackClass } from "@/shared/ui/page-header";
import { REFERENCE_TABS, type ReferenceTab } from "../config/tabs";
import { ReferenceTable, type ReferenceColumn } from "./ReferenceTable";

// «Справочники» (макет public/images/attack-types-privilage-categories.jpeg): типы атак, типы сценариев и
// категории обнаружения. Типы атак отдают описание и источник (system/custom) — менять и удалять можно только custom.
// Типы сценариев отдают только value/label. Колонки «Дата создания» из макета нет — backend её не отдаёт.

const valueLabelColumns: ReferenceColumn<SequenceValueType>[] = [
  {
    key: "value",
    header: "ID (value)",
    sortValue: (item) => item.value,
    render: (item) => <span className="font-mono text-[13px]">{item.value}</span>,
    className: "w-[45%] break-all",
  },
  {
    key: "label",
    header: "Название (label)",
    sortValue: (item) => item.label,
    render: (item) => item.label,
    className: "break-words",
  },
];

const SOURCE_ORDER: Record<string, string> = { custom: "0", system: "1" };

const attackTypeColumns: ReferenceColumn<AttackTypes>[] = [
  {
    key: "value",
    header: "ID (value)",
    sortValue: (item) => item.value,
    render: (item) => <span className="font-mono text-[13px]">{item.value}</span>,
    className: "w-[24%] break-all",
  },
  {
    key: "label",
    header: "Название (label)",
    sortValue: (item) => item.label,
    render: (item) => item.label,
    className: "w-[20%] break-words",
  },
  {
    key: "description",
    header: "Описание",
    render: (item) => item.description || <span className="text-ink-muted">—</span>,
    className: "min-w-[260px] break-words",
  },
  {
    key: "source",
    header: "Источник",
    sortValue: (item) => SOURCE_ORDER[item.source ?? ""] ?? `2${item.source ?? ""}`,
    render: (item) => <AttackTypeSourceBadge source={item.source} />,
  },
];

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1677ff] px-4 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-light"
    >
      <Plus className="size-4" />
      {label}
    </button>
  );
}

function AttackTypesTab() {
  const { data, isPending, isError, refetch } = useAttackTypes();
  const { confirmAndDelete, isPending: isDeleting } = useDeleteAttackTypes();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AttackTypes | null>(null);
  const items = data?.items ?? [];

  return (
    <>
      <ReferenceTable
        items={items}
        getId={(item) => item.value}
        itemLabel={(item) => item.label}
        columns={attackTypeColumns}
        searchText={(item) => [item.value, item.label, item.description]}
        searchPlaceholder="Поиск по ID, названию или описанию"
        canModify={isAttackTypeEditable}
        minWidth="900px"
        isPending={isPending}
        isError={isError}
        onRetry={() => refetch()}
        errorText="Не удалось загрузить типы атак"
        emptyText="Типов атак пока нет"
        actions={
          <AddButton
            label="Добавить тип атаки"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          />
        }
        onEdit={(item) => {
          setEditing(item);
          setDialogOpen(true);
        }}
        onDelete={confirmAndDelete}
        isDeleting={isDeleting}
      />
      <AttackTypeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
        existingValues={items.map((item) => item.value)}
      />
    </>
  );
}

function ScenarioTypesTab() {
  const { data: items = [], isPending, isError, refetch } = useScenarioTypes();
  const { confirmAndDelete, isPending: isDeleting } = useDeleteScenarioTypes();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SequenceValueType | null>(null);

  return (
    <>
      <ReferenceTable
        items={items}
        getId={(item) => item.value}
        itemLabel={(item) => item.label}
        columns={valueLabelColumns}
        searchText={(item) => [item.value, item.label]}
        searchPlaceholder="Поиск по ID или названию"
        isPending={isPending}
        isError={isError}
        onRetry={() => refetch()}
        errorText="Не удалось загрузить типы сценариев"
        emptyText="Типов сценариев пока нет"
        actions={
          <AddButton
            label="Добавить тип сценария"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          />
        }
        onEdit={(item) => {
          setEditing(item);
          setDialogOpen(true);
        }}
        onDelete={confirmAndDelete}
        isDeleting={isDeleting}
      />
      <ScenarioTypeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
        existingValues={items.map((item) => item.value)}
      />
    </>
  );
}

const categoryColumns: ReferenceColumn<DetectionCategory>[] = [
  {
    key: "category",
    header: "Код (category)",
    sortValue: (item) => item.category,
    render: (item) => <span className="font-mono text-[13px]">{item.category}</span>,
    className: "break-all",
  },
  {
    key: "name",
    header: "Название",
    sortValue: (item) => item.name,
    render: (item) => (
      <>
        <p>{item.name}</p>
        {item.description && <p className="mt-0.5 text-xs text-ink-muted">{item.description}</p>}
      </>
    ),
    className: "min-w-[220px]",
  },
  {
    key: "scope",
    header: "Область",
    sortValue: (item) => item.scope ?? "",
    render: (item) => item.scope || "—",
  },
  {
    key: "attack",
    header: "Тип атаки",
    sortValue: (item) => item.default_attack_type ?? "",
    render: (item) => <span className="font-mono text-[13px]">{item.default_attack_type || "—"}</span>,
    className: "break-all",
  },
  {
    key: "scenario",
    header: "Тип сценария",
    sortValue: (item) => item.default_scenario_type ?? "",
    render: (item) => <span className="font-mono text-[13px]">{item.default_scenario_type || "—"}</span>,
    className: "break-all",
  },
  {
    key: "severity",
    header: "Критичность",
    sortValue: (item) => item.default_severity ?? "",
    render: (item) =>
      item.default_severity ? (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className={cn("size-2 rounded-full", RULE_SEVERITY_DOT[item.default_severity] ?? "bg-gray-300")} />
          {item.default_severity}
        </span>
      ) : (
        "—"
      ),
  },
  {
    key: "enabled",
    header: "Статус",
    render: (item) => (
      <span
        className={cn(
          "inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap",
          item.enabled ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500",
        )}
      >
        {item.enabled ? "Включена" : "Выключена"}
      </span>
    ),
  },
];

function DetectionCategoriesTab() {
  const { data: items = [], isPending, isError, refetch } = useDetectionCategories();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <ReferenceTable
        items={items}
        getId={(item) => item.category}
        itemLabel={(item) => item.name}
        columns={categoryColumns}
        searchText={(item) => [item.category, item.name, item.description, item.default_attack_type]}
        searchPlaceholder="Поиск по коду, названию или описанию"
        isPending={isPending}
        isError={isError}
        onRetry={() => refetch()}
        errorText="Не удалось загрузить категории обнаружения"
        emptyText="Категорий обнаружения пока нет"
        actions={<AddButton label="Добавить категорию" onClick={() => setDialogOpen(true)} />}
        minWidth="1000px"
      />
      <DetectionCategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        existingValues={items.map((item) => item.category)}
      />
    </>
  );
}

export function ReferencesCatalog({ initialTab = "attack-types" }: { initialTab?: ReferenceTab }) {
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState<ReferenceTab>(initialTab);

  const selectTab = (next: ReferenceTab) => {
    setTab(next);
    // Вкладка в адресе — чтобы ссылкой можно было открыть нужный справочник
    router.replace(`${pathname}?tab=${next}`, { scroll: false });
  };

  return (
    <section className={pageStackClass}>
      <PageHeader
        title="Справочники"
        description="Централизованное управление справочными данными, используемыми в правилах обнаружения и корреляции"
      />

      <div role="tablist" aria-label="Справочники" className="flex flex-wrap gap-2">
        {REFERENCE_TABS.map((item) => {
          const active = tab === item.value;
          const Icon = item.icon;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(item.value)}
              className={cn(
                "inline-flex h-12 items-center gap-2.5 rounded-xl border px-5 text-sm font-medium transition-colors",
                active
                  ? "border-brand bg-brand text-white shadow-sm"
                  : "border-line bg-white text-ink hover:bg-surface-muted",
              )}
            >
              <Icon className={cn("size-5", active ? "text-white" : "text-brand-light")} />
              {item.label}
              <span className={cn("hidden font-normal xl:inline", active ? "text-white/80" : "text-ink-muted")}>
                ({item.hint})
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {tab === "attack-types" && <AttackTypesTab />}
        {tab === "scenario-types" && <ScenarioTypesTab />}
        {tab === "detection-categories" && <DetectionCategoriesTab />}
      </div>
    </section>
  );
}
