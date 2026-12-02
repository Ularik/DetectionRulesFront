"use client";

import { Fragment, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowDownWideNarrow,
  ArrowUpDown,
  ArrowUpNarrowWide,
  Building2,
  ChevronDown,
  CircleCheck,
  CircleOff,
  CircleSlash,
  MonitorSmartphone,
  RefreshCw,
  Server,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { PageHeader, pageStackClass } from "@/shared/ui/page-header";
import { PaginationControl } from "@/shared/ui/pagination";
import { SearchInput } from "@/shared/ui/search-input";
import { SelectPill } from "@/shared/ui/select-pill";
import { cn } from "@/shared/lib/utils";
import { routes } from "@/shared/config";
import { useOrganizations } from "@/entities/organization";
import {
  DEFAULT_WAZUH_AGENT_SORT,
  WAZUH_AGENT_ACTIVITY_LABELS,
  WAZUH_AGENT_STATUSES,
  WAZUH_AGENT_STATUS_LABELS,
  WazuhAgentStatusBadge,
  useWazuhAgents,
  type WazuhAgentActivity,
  type WazuhAgentSortBy,
  type WazuhAgentStatus,
  type WazuhAgentType,
} from "@/entities/wazuh-agent";

// «Агенты Wazuh»: GET /wazuh-agents/. Фильтры и сортировку выполняет backend, поиск и страницы — на клиенте
// (ответ без пагинации). Карточки — stats из ответа: они учитывают только организацию, не статус и активность.

const ALL = "";
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const NO_ORGANIZATION = "Не назначена";

type Sort = { sort_by: WazuhAgentSortBy; sort_order: "asc" | "desc" };

type ColumnId = "agent_id" | "agent_name" | "organization_id" | "ip" | "status" | "events_24h" | "last_keepalive" | "registered_at";

// sortKey: null — колонка без сортировки (ip в sort_by не поддерживается); wide — скрывается, когда открыта карточка
const columns: Array<{ id: ColumnId; sortKey: WazuhAgentSortBy | null; label: string; width: string; wide?: boolean }> = [
  { id: "agent_id", sortKey: "agent_id", label: "Agent ID", width: "w-[110px]" },
  { id: "agent_name", sortKey: "agent_name", label: "Имя агента", width: "w-[200px]" },
  { id: "organization_id", sortKey: "organization_id", label: "Организация", width: "w-[170px]", wide: true },
  { id: "ip", sortKey: null, label: "IP-адрес", width: "w-[140px]", wide: true },
  { id: "status", sortKey: "status", label: "Статус подключения", width: "w-[180px]" },
  { id: "events_24h", sortKey: "events_24h", label: "События за 24 часа", width: "w-[160px]" },
  { id: "last_keepalive", sortKey: "last_keepalive", label: "Последняя связь", width: "w-[170px]" },
  { id: "registered_at", sortKey: "registered_at", label: "Дата регистрации", width: "w-[170px]", wide: true },
];

// Числа и даты при первом клике удобнее смотреть от больших/свежих
const DESC_FIRST = new Set<WazuhAgentSortBy>(["events_24h", "last_keepalive", "registered_at"]);

// «Сортировать по» — все значения sort_by API; совпадает с сортировкой по заголовкам колонок
const SORT_OPTIONS: Array<{ value: WazuhAgentSortBy; label: string; asc: string; desc: string }> = [
  { value: "agent_name", label: "Имя агента", asc: "От А до Я", desc: "От Я до А" },
  { value: "agent_id", label: "Agent ID", asc: "По возрастанию", desc: "По убыванию" },
  { value: "organization_id", label: "Организация", asc: "От А до Я", desc: "От Я до А" },
  { value: "status", label: "Статус подключения", asc: "По возрастанию", desc: "По убыванию" },
  { value: "events_24h", label: "События за 24 часа", asc: "Сначала меньше", desc: "Сначала больше" },
  { value: "last_keepalive", label: "Последняя связь", asc: "Сначала давние", desc: "Сначала недавние" },
  { value: "registered_at", label: "Дата регистрации", asc: "Сначала старые", desc: "Сначала новые" },
];

function formatDateTime(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (part: number) => String(part).padStart(2, "0");
  return {
    date: `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function matchesSearch(agent: WazuhAgentType, query: string) {
  if (!query) return true;
  return [agent.agent_id, agent.agent_name, agent.ip, agent.organization_id].some((value) =>
    value?.toLowerCase().includes(query),
  );
}

const headClass = "px-3 py-3.5 text-left text-[13px] font-semibold whitespace-nowrap text-ink";
const cellClass = "px-3 py-3 text-sm text-ink align-middle";

type Props = {
  /** agent_id открытой карточки — строка подсвечивается */
  selectedId?: string | null;
  /** Карточка агента — справа от таблицы */
  detail?: ReactNode;
};

export function WazuhAgentsList({ selectedId, detail }: Props) {
  const router = useRouter();
  const compact = Boolean(detail);
  const visibleColumns = columns.filter((column) => !compact || !column.wide);
  const [organizationFilter, setOrganizationFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState<WazuhAgentStatus | "">(ALL);
  const [activityFilter, setActivityFilter] = useState<WazuhAgentActivity | "">(ALL);
  const [sort, setSort] = useState<Sort>(DEFAULT_WAZUH_AGENT_SORT);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const { data, isPending, isError, isFetching, refetch } = useWazuhAgents({
    organization_id: organizationFilter || undefined,
    status: statusFilter || undefined,
    activity: activityFilter || undefined,
    ...sort,
  });
  const { data: organizations } = useOrganizations();

  const agents = data?.items ?? [];
  const stats = data?.stats;
  const organizationNames = new Map(
    (organizations?.items ?? []).map((organization) => [organization.organization_id, organization.name]),
  );
  // В фильтре — организации из справочника и те, что встречаются у агентов
  const organizationOptions = [
    ...new Set([
      ...organizationNames.keys(),
      ...agents.map((agent) => agent.organization_id).filter((id): id is string => Boolean(id)),
      ...(organizationFilter ? [organizationFilter] : []),
    ]),
  ].sort((a, b) => (organizationNames.get(a) ?? a).localeCompare(organizationNames.get(b) ?? b, "ru"));
  const organizationLabel = (id: string) => {
    const name = organizationNames.get(id);
    return name && name !== id ? `${name} (${id})` : id;
  };

  const query = search.trim().toLowerCase();
  // Порядок задаёт backend — на клиенте только поиск и страницы
  const filtered = agents.filter((agent) => matchesSearch(agent, query));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const withPageReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const sortOption = SORT_OPTIONS.find((option) => option.value === sort.sort_by) ?? SORT_OPTIONS[0];
  const sortDirectionLabel = sort.sort_order === "asc" ? sortOption.asc : sortOption.desc;
  const SortDirectionIcon = sort.sort_order === "desc" ? ArrowDownWideNarrow : ArrowUpNarrowWide;

  const changeSortBy = (key: WazuhAgentSortBy) => {
    setSort({ sort_by: key, sort_order: DESC_FIRST.has(key) ? "desc" : "asc" });
    setPage(1);
  };

  const toggleSort = (key: WazuhAgentSortBy) => {
    setSort((current) =>
      current.sort_by === key
        ? { sort_by: key, sort_order: current.sort_order === "asc" ? "desc" : "asc" }
        : { sort_by: key, sort_order: DESC_FIRST.has(key) ? "desc" : "asc" },
    );
    setPage(1);
  };

  const hasFilters = Boolean(organizationFilter || statusFilter || activityFilter || query);

  return (
    <section className={pageStackClass}>
      <PageHeader
        title="Агенты Wazuh"
        description="Подключение агентов к Wazuh Manager и поступление событий за последние 24 часа"
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={withPageReset(setSearch)}
          placeholder="Поиск по имени, Agent ID, IP-адресу или организации"
          label="Поиск агентов"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SelectPill
          label="Организация"
          icon={<Building2 aria-hidden className="size-4 text-ink-muted" />}
          value={organizationFilter}
          display={organizationFilter ? organizationLabel(organizationFilter) : "Все"}
          onChange={withPageReset(setOrganizationFilter)}
        >
          <option value={ALL}>Все</option>
          {organizationOptions.map((id) => (
            <option key={id} value={id}>
              {organizationLabel(id)}
            </option>
          ))}
        </SelectPill>
        {/* status — подключение к Wazuh Manager, activity — наличие событий; это разные показатели */}
        <SelectPill
          label="Подключение"
          icon={<Wifi aria-hidden className="size-4 text-ink-muted" />}
          value={statusFilter}
          display={statusFilter ? WAZUH_AGENT_STATUS_LABELS[statusFilter] : "Все"}
          onChange={withPageReset((value: string) => setStatusFilter(value as WazuhAgentStatus | ""))}
        >
          <option value={ALL}>Все</option>
          {WAZUH_AGENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {WAZUH_AGENT_STATUS_LABELS[status]}
            </option>
          ))}
        </SelectPill>
        <SelectPill
          label="События"
          icon={<Activity aria-hidden className="size-4 text-ink-muted" />}
          value={activityFilter}
          display={activityFilter ? WAZUH_AGENT_ACTIVITY_LABELS[activityFilter] : "Все"}
          onChange={withPageReset((value: string) => setActivityFilter(value as WazuhAgentActivity | ""))}
        >
          <option value={ALL}>Все</option>
          <option value="active">{WAZUH_AGENT_ACTIVITY_LABELS.active}</option>
          <option value="inactive">{WAZUH_AGENT_ACTIVITY_LABELS.inactive}</option>
        </SelectPill>
        <div className="flex shrink-0 items-center gap-1.5">
          <SelectPill
            label="Сортировать по"
            ariaLabel="Сортировать по"
            icon={<ArrowUpDown aria-hidden className="size-4 text-ink-muted" />}
            value={sort.sort_by}
            display={sortOption.label}
            onChange={(value) => changeSortBy(value as WazuhAgentSortBy)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectPill>
          <button
            type="button"
            onClick={() => toggleSort(sort.sort_by)}
            aria-label={`Направление сортировки: ${sortDirectionLabel}`}
            title={sortDirectionLabel}
            className="flex size-11 items-center justify-center rounded-xl border border-line bg-white text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <SortDirectionIcon className="size-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          aria-label="Обновить список"
          title="Обновить список"
          className="ml-auto flex size-11 items-center justify-center rounded-xl border border-line bg-white text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-60"
        >
          <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Server} tone="blue" label="Всего агентов" value={stats?.total} loading={isPending} />
        <StatCard icon={CircleCheck} tone="green" label="Подключены" value={stats?.active} loading={isPending} />
        <StatCard icon={CircleOff} tone="red" label="Отключены" value={stats?.disconnected} loading={isPending} />
        <StatCard
          icon={CircleSlash}
          tone="gray"
          label="Никогда не подключались"
          value={stats?.never_connected}
          loading={isPending}
        />
      </div>

      <div
        className={cn(
          "grid items-start gap-5",
          detail && "xl:grid-cols-[minmax(0,1fr)_minmax(440px,560px)]",
        )}
      >
        <div className={cn("min-w-0", detail && "order-2 xl:order-1")}>
          {isError ? (
            <div className="space-y-3 rounded-2xl border border-line bg-white py-16 text-center">
              <p className="font-semibold text-ink">Не удалось загрузить агентов Wazuh</p>
              <Button variant="outline" onClick={() => refetch()}>
                Повторить попытку
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.04)]">
              <div className="overflow-x-auto">
                <table className={cn("w-full text-left", compact ? "min-w-[760px]" : "min-w-[1200px]")}>
                  <thead className="border-b border-line-muted bg-surface-muted">
                    <tr>
                      {visibleColumns.map((column) =>
                        column.sortKey ? (
                          <SortHead
                            key={column.id}
                            sortKey={column.sortKey}
                            sort={sort}
                            onSort={toggleSort}
                            className={column.width}
                          >
                            {column.label}
                          </SortHead>
                        ) : (
                          <th key={column.id} className={cn(headClass, column.width)}>
                            {column.label}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-muted">
                    {isPending ? (
                      Array.from({ length: 6 }).map((_, rowIndex) => (
                        <tr key={rowIndex} className="animate-pulse">
                          {visibleColumns.map((column) => (
                            <td key={column.id} className="px-3 py-4">
                              <div className="h-4 w-20 rounded bg-line-muted" />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : pageItems.length === 0 ? (
                      <tr>
                        <td colSpan={visibleColumns.length} className="px-4 py-14 text-center text-sm text-ink-muted">
                          <MonitorSmartphone className="mx-auto mb-2 h-8 w-8 text-line" />
                          {hasFilters ? "По заданным условиям агентов не найдено" : "Агентов пока нет"}
                        </td>
                      </tr>
                    ) : (
                      pageItems.map((agent) => (
                        <AgentRow
                          key={agent.agent_id}
                          agent={agent}
                          columns={visibleColumns.map((column) => column.id)}
                          isSelected={agent.agent_id === selectedId}
                          onOpen={() => router.push(routes.wazuhAgent(agent.agent_id), { scroll: false })}
                          organizationName={
                            agent.organization_id ? organizationNames.get(agent.organization_id) : undefined
                          }
                        />
                      ))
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
                  itemsLabel="агентов"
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
    </section>
  );
}

function AgentRow({
  agent,
  organizationName,
  columns: visible,
  isSelected,
  onOpen,
}: {
  agent: WazuhAgentType;
  organizationName?: string;
  columns: ColumnId[];
  isSelected: boolean;
  onOpen: () => void;
}) {
  const cells: Record<ColumnId, ReactNode> = {
    agent_id: <td className={cn(cellClass, "font-mono text-[13px] whitespace-nowrap")}>{agent.agent_id}</td>,
    agent_name: (
      <td className={cn(cellClass, "max-w-[200px] truncate font-medium")} title={agent.agent_name}>
        {agent.agent_name}
      </td>
    ),
    organization_id: (
      <td
        className={cn(cellClass, "max-w-[170px] truncate")}
        title={organizationName ?? agent.organization_id ?? undefined}
      >
        {agent.organization_id ?? <span className="text-ink-muted">{NO_ORGANIZATION}</span>}
      </td>
    ),
    // Wazuh может отдать «any» — это не адрес компьютера, показываем как есть
    ip: <td className={cn(cellClass, "font-mono text-[13px] whitespace-nowrap")}>{agent.ip || "—"}</td>,
    status: (
      <td className={cellClass}>
        <WazuhAgentStatusBadge status={agent.status} />
      </td>
    ),
    events_24h: (
      <td className={cn(cellClass, "whitespace-nowrap tabular-nums")}>
        {(agent.events_24h ?? 0).toLocaleString("ru-RU")}
      </td>
    ),
    last_keepalive: (
      <td className={cn(cellClass, "whitespace-nowrap")}>
        <DateCell value={formatDateTime(agent.last_keepalive)} />
      </td>
    ),
    registered_at: (
      <td className={cn(cellClass, "whitespace-nowrap")}>
        <DateCell value={formatDateTime(agent.registered_at)} />
      </td>
    ),
  };
  return (
    <tr
      aria-selected={isSelected || undefined}
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter") onOpen();
      }}
      className={cn(
        "cursor-pointer transition-colors outline-none focus-visible:bg-surface-muted",
        isSelected ? "bg-brand-soft/40" : "hover:bg-surface-muted",
      )}
    >
      {visible.map((id) => (
        <Fragment key={id}>{cells[id]}</Fragment>
      ))}
    </tr>
  );
}

function DateCell({ value }: { value: ReturnType<typeof formatDateTime> }) {
  if (!value) return <>—</>;
  return (
    <>
      {value.date} <span className="text-ink-muted">{value.time}</span>
    </>
  );
}

function SortHead({
  sortKey,
  sort,
  onSort,
  className,
  children,
}: {
  sortKey: WazuhAgentSortBy;
  sort: Sort;
  onSort: (key: WazuhAgentSortBy) => void;
  className?: string;
  children: ReactNode;
}) {
  const active = sort.sort_by === sortKey;
  return (
    <th
      className={cn(headClass, className)}
      aria-sort={active ? (sort.sort_order === "asc" ? "ascending" : "descending") : undefined}
    >
      <button type="button" onClick={() => onSort(sortKey)} className="inline-flex items-center gap-1.5">
        {children}
        <ChevronDown
          aria-hidden
          className={cn(
            "size-3.5 shrink-0 transition-transform",
            active ? "text-brand-light" : "text-ink-muted/60",
            active && sort.sort_order === "asc" && "rotate-180",
          )}
        />
      </button>
    </th>
  );
}

const STAT_TONES = {
  blue: { icon: "bg-brand-soft/50 text-brand-light", card: "border-line bg-white" },
  green: { icon: "bg-emerald-50 text-emerald-600", card: "border-emerald-100 bg-emerald-50/40" },
  red: { icon: "bg-red-50 text-red-500", card: "border-red-100 bg-red-50/40" },
  gray: { icon: "bg-slate-100 text-slate-500", card: "border-line bg-white" },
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
  value: number | undefined;
  loading: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-4 rounded-2xl border px-5 py-4", STAT_TONES[tone].card)}>
      <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", STAT_TONES[tone].icon)}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[13px] text-ink-muted">{label}</p>
        <p className="text-2xl font-semibold text-ink">
          {loading ? "…" : (value ?? 0).toLocaleString("ru-RU")}
        </p>
      </div>
    </div>
  );
}
