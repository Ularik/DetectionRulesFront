"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ExternalLink, Eye, EyeOff } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { PaginationControl } from "@/shared/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useScenario, useScenarioEvents } from "@/entities/scenario";
import {
  DetailField as Field,
  DetailFieldList as FieldList,
  DetailSection as Section,
} from "@/shared/ui/detail-fields";
import type { ScenarioDetailType } from "@/entities/scenario";
import type { WazuhEvent } from "@/entities/event";
import { routes } from "@/shared/config";

interface ScenarioDetailProps {
  scenarioId: string;
}

function display(value: string | number | null | undefined) {
  return value === null || value === undefined || value === "" ? "—" : value;
}

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function eventKey(event: WazuhEvent, index: number) {
  return (
    event._elastic_id ??
    event.id ??
    `${event["@timestamp"] ?? event.timestamp ?? "event"}-${index}`
  );
}

// Ссылка на карточку события: event_ref (новые ответы) или _elastic_index/_elastic_id
function eventHref(event: WazuhEvent) {
  const index = event.event_ref?.index ?? event._elastic_index;
  const id = event.event_ref?.id ?? event._elastic_id;
  return index && id ? routes.event(index, id) : null;
}

function EventUser({ event }: { event: WazuhEvent }) {
  const from =
    typeof event.data?.srcuser === "string" ? event.data.srcuser : null;
  const to =
    typeof event.data?.dstuser === "string" ? event.data.dstuser : null;
  if (!from && !to) return <span className="text-gray-400">—</span>;
  return <span>{from && to ? `${from} → ${to}` : from || to}</span>;
}

function ScenarioEventsTable({
  query,
  page,
  size,
  onPageChange,
  onSizeChange,
}: {
  query: ReturnType<typeof useScenarioEvents>;
  page: number;
  size: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}) {
  if (query.isPending) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
        Загрузка событий...
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="rounded-lg border border-red-200 bg-white p-6 text-center">
        <p className="text-sm text-red-700" role="alert">
          Не удалось загрузить события сценария.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => query.refetch()}
        >
          Повторить попытку
        </Button>
      </div>
    );
  }

  const events = query.data?.items ?? [];

  return (
    <section className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
        <h2 className="text-base font-semibold text-gray-900">
          События сценария
        </h2>
        <p className="text-sm text-gray-500">
          Показано {query.data?.returned ?? events.length} из{" "}
          {query.data?.total ?? events.length}
        </p>
      </div>
      {query.data?.missing_count ? (
        <p className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          Не удалось получить события для {query.data.missing_count} инцидентов.
        </p>
      ) : null}
      {events.length ? (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Время</TableHead>
                <TableHead>Правило</TableHead>
                <TableHead>Агент / хост</TableHead>
                <TableHead>IP хоста</TableHead>
                <TableHead>Пользователь</TableHead>
                <TableHead>Декодер</TableHead>
                <TableHead>Источник журнала</TableHead>
                <TableHead>Событие</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event, index) => {
                const href = eventHref(event);
                const rule = event.rule;
                return (
                  <TableRow key={eventKey(event, index)}>
                    <TableCell className="whitespace-nowrap">
                      {href ? (
                        <Link
                          href={href}
                          className="inline-flex items-center gap-1.5 text-blue-700 hover:underline"
                        >
                          {formatDate(event["@timestamp"] ?? event.timestamp)}
                          <ExternalLink aria-hidden className="size-3.5" />
                        </Link>
                      ) : (
                        formatDate(event["@timestamp"] ?? event.timestamp)
                      )}
                    </TableCell>
                    <TableCell className="min-w-56">
                      {rule?.description ? (
                        <>
                          <div className="font-medium text-gray-900">
                            {rule.description}
                          </div>
                          <div className="mt-1 text-xs text-gray-500">
                            {[
                              rule.id && `ID ${rule.id}`,
                              rule.level !== null &&
                                rule.level !== undefined &&
                                `уровень ${rule.level}`,
                              rule.mitre?.id?.length &&
                                rule.mitre.id.join(", "),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        </>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-gray-900">
                        {event.agent?.name ||
                          event.host?.name ||
                          event.host?.hostname ||
                          "—"}
                      </div>
                      {event.agent?.id && (
                        <div className="mt-1 text-xs text-gray-500">
                          Агент {event.agent.id}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {event.host?.ip?.length
                        ? event.host.ip.join(", ")
                        : event.agent?.ip || "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <EventUser event={event} />
                    </TableCell>
                    <TableCell>
                      <div>{event.decoder?.name || "—"}</div>
                      {event.decoder?.ftscomment && (
                        <div className="mt-1 max-w-56 text-xs text-gray-500">
                          {event.decoder.ftscomment}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>{event.location || "—"}</div>
                      {event.predecoder?.program_name && (
                        <div className="mt-1 text-xs text-gray-500">
                          {event.predecoder.program_name}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="max-w-120">
                      {event.full_log ? (
                        <details>
                          <summary className="max-w-110 cursor-pointer truncate text-sm text-gray-700">
                            {event.full_log}
                          </summary>
                          <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap wrap-break-word rounded-md bg-gray-50 p-3 text-xs text-gray-700">
                            {event.full_log}
                          </pre>
                        </details>
                      ) : (
                        <span className="text-gray-400">
                          Нет текста события
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="p-6 text-center text-sm text-gray-500">
          События не найдены
        </p>
      )}
      <div className="px-4 pb-3">
        <PaginationControl
          page={page}
          limit={size}
          total={query.data?.total ?? 0}
          onPageChange={onPageChange}
          onLimitChange={onSizeChange}
          isLoading={query.isFetching}
        />
      </div>
    </section>
  );
}

function ScenarioContent({
  scenario,
  data,
  eventsVisible,
  eventsQuery,
  eventsPage,
  eventsSize,
  onEventsPageChange,
  onEventsSizeChange,
  onToggleEvents,
}: {
  scenario: ScenarioDetailType;
  data: NonNullable<ReturnType<typeof useScenario>["data"]>;
  eventsVisible: boolean;
  eventsQuery: ReturnType<typeof useScenarioEvents>;
  eventsPage: number;
  eventsSize: number;
  onEventsPageChange: (page: number) => void;
  onEventsSizeChange: (size: number) => void;
  onToggleEvents: () => void;
}) {
  return (
    <>
      <header className="mb-6 border-b border-gray-200 pb-5">
        <Link
          href={routes.scenarios}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-950"
        >
          <ArrowLeft className="h-4 w-4" />К списку сценариев
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-2 text-sm text-gray-500">Детали сценария</p>
            <h1 className="break-all font-mono text-xl font-bold text-gray-950">
              {scenario.scenario_id}
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              {display(scenario.scenario_type)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-700">
              {display(scenario.status)}
            </span>
            <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-700">
              Аналитик: {display(scenario.analyst_status)}
            </span>
          </div>
        </div>
      </header>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Связанные инциденты", value: data.related_incident_count },
          { label: "Сырые события", value: data.raw_event_count },
          { label: "Совпадения IoC", value: data.ioc_match_count },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-lg border border-gray-200 bg-white px-4 py-3"
          >
            <p className="text-xs font-medium text-gray-500">{metric.label}</p>
            <p className="mt-1 text-lg font-semibold text-gray-900">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-6 space-y-3">
        <Button
          type="button"
          variant="outline"
          aria-expanded={eventsVisible}
          onClick={onToggleEvents}
        >
          {eventsVisible ? (
            <EyeOff aria-hidden="true" />
          ) : (
            <Eye aria-hidden="true" />
          )}
          {eventsVisible ? "Скрыть события" : "Показать события"}
        </Button>
        {eventsVisible && (
          <ScenarioEventsTable
            query={eventsQuery}
            page={eventsPage}
            size={eventsSize}
            onPageChange={onEventsPageChange}
            onSizeChange={onEventsSizeChange}
          />
        )}
      </div>

      <div className="space-y-5">
        <Section title="Сводка">
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field
              label="Ключ сценария"
              value={display(scenario.scenario_key)}
            />
            <Field
              label="Статус движка"
              value={display(scenario.engine_status)}
            />
            <Field
              label="Первая активность"
              value={formatDate(scenario.first_seen)}
            />
            <Field
              label="Последняя активность"
              value={formatDate(scenario.last_seen)}
            />
            <Field
              label="Критичность IoC"
              value={display(scenario.ioc_severity)}
            />
            <Field
              label="Уверенность IoC"
              value={display(scenario.ioc_confidence)}
            />
            <Field
              label="В черном списке"
              value={scenario.blacklisted ? "Да" : "Нет"}
            />
            <FieldList
              label="Источники черного списка"
              values={scenario.blacklist_sources}
            />
          </dl>
        </Section>

        <Section title="Источник и назначение">
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="IP источника" value={display(scenario.source_ip)} />
            <FieldList label="IP источников" values={scenario.source_ips} />
            <Field
              label="Пользователь источника"
              value={display(scenario.source_user)}
            />
            <FieldList
              label="Пользователи источника"
              values={scenario.source_users}
            />
            <FieldList label="Хосты источника" values={scenario.source_hosts} />
            <Field
              label="Узел наблюдения"
              value={display(scenario.observer_host)}
            />
            <Field
              label="IP назначения"
              value={display(scenario.destination_ip)}
            />
            <FieldList
              label="IP назначений"
              values={scenario.destination_ips}
            />
            <Field
              label="Хост назначения"
              value={display(scenario.destination_host)}
            />
            <FieldList
              label="Хосты назначения"
              values={scenario.destination_hosts}
            />
          </dl>
        </Section>

        <Section title="Актив">
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="ID актива" value={display(scenario.asset_id)} />
            <Field label="Имя хоста" value={display(scenario.asset_hostname)} />
            <Field label="Тип актива" value={display(scenario.asset_type)} />
            <Field
              label="Критичность"
              value={display(scenario.asset_criticality)}
            />
            <FieldList label="Теги" values={scenario.asset_tags} />
          </dl>
        </Section>

        <Section title="Детекция и рекомендации">
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <FieldList label="ID правил" values={scenario.detection_rule_ids} />
            <FieldList
              label="Категории обнаружения"
              values={scenario.detection_categories}
            />
            <FieldList
              label="Описания правил"
              values={scenario.detection_rule_descriptions}
            />
            <FieldList label="Рекомендации" values={scenario.recommendations} />
            <FieldList label="Сигнатуры" values={scenario.signatures} />
            <FieldList label="URI запросов" values={scenario.request_uris} />
            <FieldList label="Payload" values={scenario.payloads} />
          </dl>
        </Section>

        <Section title="MITRE ATT&CK">
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <FieldList label="ID" values={data.mitre.ids} />
            <FieldList label="Тактики" values={data.mitre.tactics} />
            <FieldList label="Техники" values={data.mitre.techniques} />
          </dl>
        </Section>

        <Section title="Индикаторы компрометации">
          {scenario.ioc_matches.length ? (
            <div className="divide-y divide-gray-200">
              {scenario.ioc_matches.map((ioc) => (
                <div
                  key={ioc.ioc_id}
                  className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-4"
                >
                  <Field label="Тип" value={ioc.ioc_type} />
                  <Field label="Значение" value={ioc.value} />
                  <Field label="Угроза" value={ioc.threat_type} />
                  <Field
                    label="Серьезность / уверенность"
                    value={`${ioc.severity} / ${ioc.confidence}`}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Совпадений IoC нет</p>
          )}
        </Section>

        <Section title="Связанные инциденты">
          {data.related_incidents.length ? (
            <div className="divide-y divide-gray-200">
              {data.related_incidents.map((incident) => (
                <div
                  key={incident.incident_id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <Link
                      href={routes.incident(incident.incident_id)}
                      className="font-mono text-sm font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                    >
                      {incident.incident_id}
                    </Link>
                    <p className="mt-1 text-xs text-gray-500">
                      {display(incident.attack_type)} ·{" "}
                      {formatDate(incident.start_time)}
                    </p>
                  </div>
                  <span className="rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">
                    {display(incident.severity)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Связанных инцидентов нет</p>
          )}
        </Section>
      </div>
    </>
  );
}

export function ScenarioDetails({ scenarioId }: ScenarioDetailProps) {
  const [eventsVisible, setEventsVisible] = useState(false);
  const [eventsPage, setEventsPage] = useState(1);
  const [eventsSize, setEventsSize] = useState(10);
  const query = useScenario(scenarioId);
  const eventsQuery = useScenarioEvents(
    scenarioId,
    { page: eventsPage, size: eventsSize },
    eventsVisible,
  );

  if (query.isPending) {
    return (
      <div className="space-y-4" aria-label="Загрузка сценария">
        <div className="h-24 animate-pulse rounded-lg bg-gray-100" />
        <div className="h-40 animate-pulse rounded-lg bg-gray-100" />
        <div className="h-64 animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <section className="rounded-lg border border-red-200 bg-white p-6 text-center">
        <p className="text-sm text-red-700">
          Не удалось загрузить сценарий. Возможно, он был удален.
        </p>
        <button
          type="button"
          onClick={() => query.refetch()}
          className="mt-3 text-sm font-medium text-gray-700 underline underline-offset-4 hover:text-gray-950"
        >
          Повторить попытку
        </button>
      </section>
    );
  }

  return (
    <div>
      <ScenarioContent
        scenario={query.data.scenario}
        data={query.data}
        eventsVisible={eventsVisible}
        eventsQuery={eventsQuery}
        eventsPage={eventsPage}
        eventsSize={eventsSize}
        onEventsPageChange={setEventsPage}
        onEventsSizeChange={(size) => {
          setEventsSize(size);
          setEventsPage(1);
        }}
        onToggleEvents={() => setEventsVisible((visible) => !visible)}
      />
    </div>
  );
}
