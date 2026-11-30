import { Layers, Target, Workflow, type LucideIcon } from "lucide-react";

// Без "use client": список нужен и серверному view (проверка ?tab=)

export type ReferenceTab = "attack-types" | "scenario-types" | "detection-categories";

export const REFERENCE_TABS: { value: ReferenceTab; label: string; hint: string; icon: LucideIcon }[] = [
  { value: "attack-types", label: "Типы атак", hint: "Attack Types", icon: Target },
  { value: "scenario-types", label: "Типы сценариев", hint: "Scenario Types", icon: Workflow },
  { value: "detection-categories", label: "Категории обнаружения", hint: "Detection Categories", icon: Layers },
];

export const isReferenceTab = (value: string | undefined): value is ReferenceTab =>
  REFERENCE_TABS.some((item) => item.value === value);
