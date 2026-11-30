"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAttackTypes } from "@/entities/attack-type";
import { useScenarioTypes } from "@/entities/correlation-rule";
import { useMitreTechniques } from "@/entities/mitre-technique";
import {
  RULE_SEVERITIES,
  RULE_SEVERITY_DOT,
  useDetectionScopes,
  type DetectionCategoryCreate,
  type SeverityHint,
} from "@/entities/rule";
import { getErrorMessage } from "@/shared/lib/errors";
import { cn } from "@/shared/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import {
  ChipsInput,
  Field,
  SearchSelect,
  SelectBox,
  Toggle,
  controlClass,
  textareaClass,
} from "@/shared/ui/form";
import { useCreateDetectionCategory } from "../model/mutations";

// Создание категории обнаружения (DetectionCategoryCreateSchema). Значения по умолчанию
// подставляются в правило обнаружения при выборе категории

const CODE_PATTERN = /^[a-z0-9_]+$/;

type Values = Required<Omit<DetectionCategoryCreate, "default_scenario_type">> & {
  default_scenario_type: string;
};

type Errors = Partial<Record<"category" | "scope" | "name" | "default_attack_type", string>>;

const EMPTY: Values = {
  category: "",
  scope: "",
  name: "",
  description: "",
  default_attack_type: "",
  default_scenario_type: "",
  default_severity: "medium",
  default_mitre_ids: [],
  default_tactics: [],
  enabled: true,
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Коды, которые уже есть в справочнике */
  existingValues?: readonly string[];
};

export function DetectionCategoryDialog({ open, onOpenChange, existingValues = [] }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto bg-white sm:max-w-2xl">
        {open && (
          <DetectionCategoryForm existingValues={existingValues} onClose={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DetectionCategoryForm({
  existingValues,
  onClose,
}: {
  existingValues: readonly string[];
  onClose: () => void;
}) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const { data: scopes = [], isPending: scopesPending } = useDetectionScopes();
  const { data: attackTypesData, isPending: attackTypesPending } = useAttackTypes();
  const { data: scenarioTypes = [], isPending: scenarioTypesPending } = useScenarioTypes();
  const { data: techniques = [] } = useMitreTechniques();
  const createCategory = useCreateDetectionCategory();

  const attackTypeOptions = attackTypesData?.items ?? [];
  const scenarioOptions = useMemo(
    () => [{ value: "", label: "Не задан" }, ...scenarioTypes],
    [scenarioTypes],
  );
  const mitreIds = useMemo(() => techniques.map((technique) => technique.mitre_id), [techniques]);
  const tactics = useMemo(
    () => [...new Set(techniques.flatMap((technique) => technique.tactics))].sort(),
    [techniques],
  );

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    const code = values.category.trim();
    if (!code) next.category = "Укажите код категории";
    else if (!CODE_PATTERN.test(code)) next.category = "Только строчные буквы, цифры и «_»";
    else if (existingValues.includes(code)) next.category = "Такая категория уже есть";
    if (!values.scope) next.scope = "Выберите область применения";
    if (!values.name.trim()) next.name = "Укажите название";
    if (!values.default_attack_type) next.default_attack_type = "Выберите тип атаки";
    return next;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const payload: DetectionCategoryCreate = {
      ...values,
      category: values.category.trim(),
      name: values.name.trim(),
      description: values.description.trim(),
      default_scenario_type: values.default_scenario_type || null,
    };
    createCategory.mutate(payload, {
      onSuccess: () => {
        toast.success(`Категория «${payload.name}» добавлена`);
        onClose();
      },
      onError: (error) => toast.error(getErrorMessage(error, "Не удалось добавить категорию обнаружения")),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="space-y-1 pr-8">
        <DialogTitle className="text-ink">Добавить категорию обнаружения</DialogTitle>
        <DialogDescription className="text-xs text-ink-muted">
          Значения по умолчанию подставляются в правило обнаружения при выборе категории.
        </DialogDescription>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Код (category)" required error={errors.category}>
          <input
            value={values.category}
            onChange={(event) => set("category", event.target.value)}
            placeholder="path_traversal"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(errors.category) || undefined}
            className={controlClass}
          />
        </Field>
        <Field label="Название (name)" required error={errors.name}>
          <input
            value={values.name}
            onChange={(event) => set("name", event.target.value)}
            placeholder="Path Traversal"
            autoComplete="off"
            aria-invalid={Boolean(errors.name) || undefined}
            className={controlClass}
          />
        </Field>
        <Field label="Область применения (scope)" required error={errors.scope}>
          <SelectBox
            value={values.scope}
            onChange={(value) => set("scope", value)}
            ariaLabel="Область применения"
            invalid={Boolean(errors.scope)}
            disabled={scopesPending}
          >
            <option value="">{scopesPending ? "Загрузка…" : "Выберите область"}</option>
            {scopes.map((scope) => (
              <option key={scope.scope} value={scope.scope}>
                {scope.name || scope.scope}
              </option>
            ))}
          </SelectBox>
        </Field>
        <Field label="Критичность по умолчанию">
          <SelectBox
            value={values.default_severity}
            onChange={(value) => set("default_severity", value as SeverityHint)}
            ariaLabel="Критичность по умолчанию"
            prefix={<span className={cn("block size-2 rounded-full", RULE_SEVERITY_DOT[values.default_severity])} />}
          >
            {RULE_SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {severity}
              </option>
            ))}
          </SelectBox>
        </Field>
        <Field label="Тип атаки по умолчанию" required error={errors.default_attack_type}>
          <SearchSelect
            value={values.default_attack_type}
            onChange={(value) => set("default_attack_type", value)}
            options={attackTypeOptions}
            loading={attackTypesPending}
            placeholder="Выберите тип атаки"
            searchPlaceholder="Поиск типа атаки…"
            ariaLabel="Тип атаки по умолчанию"
            invalid={Boolean(errors.default_attack_type)}
          />
        </Field>
        <Field label="Тип сценария по умолчанию">
          <SearchSelect
            value={values.default_scenario_type}
            onChange={(value) => set("default_scenario_type", value)}
            options={scenarioOptions}
            loading={scenarioTypesPending}
            placeholder="Не задан"
            searchPlaceholder="Поиск сценария…"
            ariaLabel="Тип сценария по умолчанию"
          />
        </Field>
      </div>

      <Field label="Описание">
        <textarea
          value={values.description}
          onChange={(event) => set("description", event.target.value)}
          rows={2}
          placeholder="Попытки выхода за пределы каталога веб-приложения"
          className={textareaClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Техники MITRE">
          <ChipsInput
            values={values.default_mitre_ids}
            onChange={(next) => set("default_mitre_ids", next.map((id) => id.toUpperCase()))}
            suggestions={mitreIds}
            placeholder="T1083…"
            mono
            validate={(value) =>
              !mitreIds.length || mitreIds.includes(value.toUpperCase()) ? null : "Нет такой техники в каталоге MITRE"
            }
          />
        </Field>
        <Field label="Тактики MITRE">
          <ChipsInput
            values={values.default_tactics}
            onChange={(next) => set("default_tactics", next)}
            suggestions={tactics}
            placeholder="discovery…"
          />
        </Field>
      </div>

      <Toggle
        checked={values.enabled}
        onChange={(checked) => set("enabled", checked)}
        label={values.enabled ? "Категория включена" : "Категория выключена"}
      />

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-10 items-center rounded-lg border border-line bg-surface-muted px-4 text-sm text-ink hover:bg-line-muted"
        >
          Отмена
        </button>
        <button
          type="submit"
          disabled={createCategory.isPending}
          className="inline-flex h-10 items-center rounded-lg bg-brand-light px-5 text-sm font-semibold text-white hover:bg-brand disabled:opacity-60"
        >
          {createCategory.isPending ? "Создание..." : "Создать"}
        </button>
      </div>
    </form>
  );
}
