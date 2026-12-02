"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { DropdownSelect } from "./dropdown-select";

// Фильтр-«пилюля» из макетов CERT-KG SIEM: «Тип: Все ▾». Варианты — <option>, как у нативного select
export function SelectPill({
  label,
  value,
  display,
  onChange,
  icon,
  ariaLabel,
  className,
  children,
}: {
  label: string;
  value: string;
  display: string;
  onChange: (value: string) => void;
  icon?: ReactNode;
  /** По умолчанию «Фильтр: {label}» */
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <DropdownSelect
      value={value}
      onChange={onChange}
      ariaLabel={ariaLabel ?? `Фильтр: ${label}`}
      display={display}
      valueClassName={cn("max-w-[150px]", value && "font-medium")}
      leading={
        <>
          {icon}
          <span className="shrink-0 text-ink-muted">{label}:</span>
        </>
      }
      className={cn(
        "h-11 shrink-0 rounded-xl border border-line bg-white px-3.5 hover:bg-surface-muted focus-visible:border-brand-light focus-visible:ring-2 focus-visible:ring-brand-light/20 data-[state=open]:border-brand-light",
        className,
      )}
    >
      {children}
    </DropdownSelect>
  );
}
