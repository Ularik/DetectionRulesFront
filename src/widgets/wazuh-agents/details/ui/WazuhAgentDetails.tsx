"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Activity, Cpu, ShieldCheck, Wifi, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { getErrorMessage } from "@/shared/lib/errors";
import { routes } from "@/shared/config";
import {
  WazuhAgentStatusBadge,
  formatWazuhDateTime,
  parseWazuhAgentOs,
  useWazuhAgent,
  useWazuhAgentActivity,
  type WazuhAgentDetailType,
} from "@/entities/wazuh-agent";

// Карточка агента справа от таблицы: GET /wazuh-agents/{id} (система, подключение, syscheck)
// и GET /wazuh-agents/{id}/activity (события, алерты и инциденты за 24 часа) — грузятся независимо

const iconClass = "size-4 shrink-0 text-ink";
const NOT_FOUND = "Агент Wazuh не найден или недоступен";

function Card({ icon, title, aside, children }: { icon: ReactNode; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-[10px] border border-[#e5e7eb] bg-white px-4 pt-3 pb-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          {icon}
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Row({ label, title, children }: { label: string; title?: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 text-xs">
      <dt className="w-[42%] shrink-0 text-ink-muted">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-ink" title={title}>
        {children ?? "—"}
      </dd>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-1 rounded-[10px] border border-[#e5e7eb] px-3 py-2" title={hint}>
      <span className="text-[11px] text-ink-muted">{label}</span>
      <span className="text-lg font-semibold break-words text-ink tabular-nums">{value}</span>
    </div>
  );
}

function ErrorLine({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      <span role="alert">{text}</span>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Повторить
        </Button>
      )}
    </div>
  );
}

function ActivityCard({ agentId }: { agentId: string }) {
  const { data, isPending, isError, error, refetch } = useWazuhAgentActivity(agentId);

  let body: ReactNode;
  if (isPending) {
    body = (
      <div className="grid animate-pulse grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-[62px] rounded-[10px] bg-line-muted" />
        ))}
      </div>
    );
  } else if (isError || !data) {
    body = <ErrorLine text={getErrorMessage(error, "Не удалось получить активность агента")} onRetry={() => refetch()} />;
  } else {
    body = (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric label="Событий в индексе" value={data.indexed_events.toLocaleString("ru-RU")} />
        <Metric label="Алертов" value={data.alerts_24h.toLocaleString("ru-RU")} />
        <Metric
          label="Инцидентов по хосту"
          value={data.host_related_incidents.toLocaleString("ru-RU")}
          hint="Инциденты, связанные с хостом агента"
        />
        <Metric
          label="Последнее событие"
          value={<span className="text-sm">{formatWazuhDateTime(data.last_event_at) ?? "Нет событий"}</span>}
        />
      </div>
    );
  }

  const period =
    data && formatWazuhDateTime(data.from_time) && formatWazuhDateTime(data.to_time)
      ? `${formatWazuhDateTime(data.from_time)} — ${formatWazuhDateTime(data.to_time)}`
      : undefined;

  return (
    <Card
      icon={<Activity className={iconClass} />}
      title={`Активность за ${data?.period_hours ?? 24} ч`}
      aside={period && <span className="text-[11px] text-ink-muted">{period}</span>}
    >
      {body}
    </Card>
  );
}

function AgentContent({ agent }: { agent: WazuhAgentDetailType }) {
  const os = parseWazuhAgentOs(agent.os);
  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-line bg-surface p-2">
      <header className="flex min-h-11 flex-wrap items-center gap-3 rounded-[10px] border border-[#e5e7eb] bg-white py-2 pr-3 pl-3">
        <span className="rounded-md bg-[#8fcdf1]/60 px-2.5 font-mono text-sm leading-6 font-semibold text-[#1067c2]">
          {agent.agent_id}
        </span>
        <h2 className="min-w-0 flex-1 text-base font-semibold break-words text-ink">{agent.agent_name}</h2>
        <WazuhAgentStatusBadge status={agent.status} />
        <CloseLink />
      </header>

      <ActivityCard agentId={agent.agent_id} />

      <div className="grid gap-3 md:grid-cols-2">
        <Card icon={<Wifi className={iconClass} />} title="Подключение">
          <dl className="flex flex-col gap-2">
            <Row label="Статус">
              <WazuhAgentStatusBadge status={agent.status} />
            </Row>
            {/* Wazuh может отдать «any» — это не адрес компьютера, показываем как есть */}
            <Row label="IP-адрес">
              {agent.ip ? <span className="font-mono">{agent.ip}</span> : null}
            </Row>
            <Row label="Последняя связь">{formatWazuhDateTime(agent.last_keepalive)}</Row>
            <Row label="Версия агента">{agent.version}</Row>
          </dl>
        </Card>

        <Card icon={<ShieldCheck className={iconClass} />} title="Проверка целостности (syscheck)">
          {/* Строки Wazuh вида «Wed Dec  2 13:35:27 2026» — не ISO, выводятся как текст */}
          <dl className="flex flex-col gap-2">
            <Row label="Начало">{agent.syscheck_last_started}</Row>
            <Row label="Окончание">{agent.syscheck_last_ended}</Row>
          </dl>
        </Card>

        <Card icon={<Cpu className={iconClass} />} title="Система">
          <dl className="flex flex-col gap-2">
            <Row label="ОС" title={os?.raw}>
              {os?.platform}
            </Row>
            <Row label="Хост">{os?.hostname}</Row>
            <Row label="Ядро">{os?.kernel}</Row>
            <Row label="Архитектура">{os?.architecture}</Row>
            <Row label="Сборка">{os?.build && <span className="text-[11px]">{os.build}</span>}</Row>
          </dl>
        </Card>
      </div>
    </div>
  );
}

function CloseLink({ className }: { className?: string }) {
  return (
    <Link
      href={routes.wazuhAgents}
      scroll={false}
      aria-label="Закрыть карточку агента"
      title="Закрыть"
      className={cn("flex size-7 items-center justify-center rounded-md text-ink hover:bg-surface-muted", className)}
    >
      <X className="size-[18px]" />
    </Link>
  );
}

export function WazuhAgentDetails({ agentId }: { agentId: string }) {
  const { data, isPending, isError, error, refetch } = useWazuhAgent(agentId);

  if (isPending) {
    return (
      <div className="flex animate-pulse flex-col gap-3" aria-busy="true">
        <div className="h-11 rounded-[10px] bg-line-muted" />
        <div className="h-28 rounded-[10px] bg-line-muted" />
        <div className="h-40 rounded-[10px] bg-line-muted" />
      </div>
    );
  }

  if (isError || !data) {
    const message = getErrorMessage(error, isError ? "Не удалось загрузить агента" : NOT_FOUND);
    return (
      <div className="space-y-3 rounded-[10px] border border-[#e5e7eb] bg-white px-4 py-16 text-center">
        <p className="font-semibold text-ink" role="alert">
          {message}
        </p>
        <p className="font-mono text-xs text-ink-muted">Agent ID: {agentId}</p>
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            Повторить попытку
          </Button>
          <Button variant="ghost" asChild>
            <Link href={routes.wazuhAgents} scroll={false}>
              Закрыть
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return <AgentContent agent={data} />;
}
