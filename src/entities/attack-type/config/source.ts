import type { AttackTypeSource, AttackTypes } from "../model/types";

export const ATTACK_TYPE_SOURCE_LABELS: Record<AttackTypeSource, string> = {
  system: "Системный",
  custom: "Пользовательский",
};

export const ATTACK_TYPE_SOURCE_STYLES: Record<AttackTypeSource, string> = {
  system: "bg-[#e6f4fb] text-[#0b6e99]",
  custom: "bg-[#f3e8ff] text-[#7e22ce]",
};

/** Менять и удалять можно только добавленные вручную типы; без source решение оставляем backend */
export const isAttackTypeEditable = (item: Pick<AttackTypes, "source">) => item.source !== "system";
