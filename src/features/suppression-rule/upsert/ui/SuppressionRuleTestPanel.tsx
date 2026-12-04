"use client";

import { useState } from "react";
import { CircleCheck, CircleX, Play, RefreshCw } from "lucide-react";
import {
  suppressionActionLabel,
  suppressionDecisionLabel,
  suppressionSeverityLabel,
  type SuppressionRuleCreateType,
  type SuppressionTestIncident,
  useSuppressionTestIncident,
} from "@/entities/suppression-rule";
import { getErrorMessage } from "@/shared/lib/errors";
import { Field, textareaClass } from "@/shared/ui/form";
import { cn } from "@/shared/lib/utils";
import { useTestSuppressionRule } from "../model/mutations";

const valueOrDash = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === "" ? "—" : value;

/**
 * Тест в два шага: POST /generate-test строит синтетический инцидент под условия правила,
 * пользователь может его поправить, затем POST /test проверяет правило на полном объекте
 */
export function SuppressionRuleTestPanel({ getRule }: { getRule: () => SuppressionRuleCreateType }) {
  // Снимок правила из формы на момент генерации; id растёт при каждом нажатии «Сгенерировать»
  const [request, setRequest] = useState(() => ({ id: 0, rule: getRule() }));
  // Правки пользователя относятся к конкретной генерации — новая генерация их сбрасывает
  const [edited, setEdited] = useState<{ id: number; text: string } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const generation = useSuppressionTestIncident(request.id, request.rule);
  const { mutate, data, error, isPending, reset } = useTestSuppressionRule();
  const loading = generation.isFetching;

  const generatedText = generation.data ? JSON.stringify(generation.data.incident, null, 2) : "";
  const incidentText = edited?.id === request.id ? edited.text : generatedText;

  const generate = () => {
    reset();
    setParseError(null);
    setRequest((current) => ({ id: current.id + 1, rule: getRule() }));
  };

  const run = () => {
    let incident: unknown;
    try {
      incident = JSON.parse(incidentText);
    } catch {
      setParseError("Инцидент должен быть корректным JSON");
      return;
    }
    if (!incident || typeof incident !== "object" || Array.isArray(incident) || !("incident_id" in incident)) {
      setParseError("Нужен JSON-объект инцидента с полем incident_id");
      return;
    }
    setParseError(null);
    mutate({ rule: getRule(), incident: incident as SuppressionTestIncident });
  };

  const result = data?.result;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-ink-muted">
        Правило проверяется в текущем виде из формы, без сохранения. Инцидент генерирует движок под условия
        правила — его можно отредактировать (например, изменить значения, чтобы проверить обратный случай) и
        запустить тест. Объект отправляется целиком, не удаляйте из него поля.
      </p>
      {generation.isError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {getErrorMessage(generation.error, "Не удалось сгенерировать тестовый инцидент")}
        </p>
      )}
      {generation.data && !loading && !generation.isError && (
        <p className="text-xs text-ink-muted">
          {generation.data.synthetic ? "Синтетический инцидент" : "Инцидент"} сгенерирован по правилу — правило на нём{" "}
          <span className={generation.data.matched ? "text-emerald-700" : "text-red-700"}>
            {generation.data.matched ? "срабатывает" : "не срабатывает"}
          </span>
          .
        </p>
      )}
      <Field label="Инцидент (JSON)" required error={parseError ?? undefined}>
        <textarea
          value={incidentText}
          onChange={(event) => {
            setEdited({ id: request.id, text: event.target.value });
            reset();
          }}
          spellCheck={false}
          disabled={loading}
          placeholder={loading ? "Генерация инцидента..." : '{ "incident_id": "TEST-1" }'}
          rows={18}
          className={cn(textareaClass, "font-mono text-xs")}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={run}
          disabled={isPending || loading || !incidentText.trim()}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-light px-3.5 text-sm font-medium text-white hover:bg-brand disabled:opacity-60"
        >
          <Play className="size-4" />
          {isPending ? "Проверка..." : "Запустить тест"}
        </button>
        <button
          type="button"
          onClick={generate}
          disabled={loading}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3.5 text-sm text-ink hover:bg-surface-muted disabled:opacity-60"
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          {loading ? "Генерация..." : "Сгенерировать по правилу"}
        </button>
      </div>
      {data && (
        <div
          className={cn(
            "flex flex-col gap-2 rounded-lg border px-3 py-2.5 text-sm",
            data.matched
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-gray-200 bg-surface-muted text-ink",
          )}
        >
          <p className="flex items-center gap-2 font-medium">
            {data.matched ? <CircleCheck className="size-4" /> : <CircleX className="size-4" />}
            {!data.matched
              ? "Правило не сработало на этом инциденте"
              : result?.suppressed
                ? "Правило сработало — инцидент будет подавлен"
                : "Правило сработало, но инцидент не подавляется"}
          </p>
          {data.matched && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt className="text-ink-muted">Режим</dt>
              <dd className="font-mono">{valueOrDash(data.mode)}</dd>
              <dt className="text-ink-muted">Причина</dt>
              <dd>{valueOrDash(data.reason)}</dd>
              {result && (
                <>
                  <dt className="text-ink-muted">Итоговая критичность</dt>
                  <dd>{valueOrDash(suppressionSeverityLabel(result.severity))}</dd>
                  <dt className="text-ink-muted">Решение</dt>
                  <dd>{valueOrDash(suppressionDecisionLabel(result.decision))}</dd>
                  <dt className="text-ink-muted">Действие</dt>
                  <dd>{valueOrDash(suppressionActionLabel(result.action))}</dd>
                  <dt className="text-ink-muted">Risk score</dt>
                  <dd>{valueOrDash(result.risk_score)}</dd>
                  <dt className="text-ink-muted">Suppressed</dt>
                  <dd>{result.suppressed ? "да" : "нет"}</dd>
                </>
              )}
            </dl>
          )}
        </div>
      )}
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {getErrorMessage(error, "Не удалось выполнить тест")}
        </p>
      )}
    </div>
  );
}
