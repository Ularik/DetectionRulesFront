"use client";

import {
  Children,
  Fragment,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { cn } from "@/shared/lib/utils";
import { SelectContent, SelectGroup, SelectItem, SelectLabel } from "./select";

// Выпадающий список в стиле макета вместо нативного <select>: системное меню браузера не стилизуется.
// Варианты описываются как у <select> — <option> и <optgroup>, поэтому замена не требует переписывать опции.

type ParsedOption = { kind: "option"; value: string; label: ReactNode; disabled?: boolean };
type ParsedGroup = { kind: "group"; label: string; options: ParsedOption[] };
type ParsedItem = ParsedOption | ParsedGroup;

// Radix Select не принимает пустую строку как значение пункта («Все», «Без организации»)
const EMPTY_VALUE = "__empty__";
const encode = (value: string) => (value === "" ? EMPTY_VALUE : value);
const decode = (value: string) => (value === EMPTY_VALUE ? "" : value);

function parseOption(element: ReactElement<ComponentProps<"option">>): ParsedOption {
  const { value, children, disabled } = element.props;
  return { kind: "option", value: String(value ?? ""), label: children, disabled };
}

function parseItems(children: ReactNode): ParsedItem[] {
  return Children.toArray(children).flatMap((child): ParsedItem[] => {
    if (!isValidElement(child)) return [];
    if (child.type === Fragment) {
      return parseItems((child.props as { children?: ReactNode }).children);
    }
    if (child.type === "option") {
      return [parseOption(child as ReactElement<ComponentProps<"option">>)];
    }
    if (child.type === "optgroup") {
      const props = child.props as ComponentProps<"optgroup">;
      const options = parseItems(props.children).filter(
        (item): item is ParsedOption => item.kind === "option",
      );
      return options.length ? [{ kind: "group", label: String(props.label ?? ""), options }] : [];
    }
    return [];
  });
}

const findOption = (items: ParsedItem[], value: string) =>
  items
    .flatMap((item) => (item.kind === "group" ? item.options : [item]))
    .find((option) => option.value === value);

export type DropdownSelectProps = {
  value: string;
  onChange: (value: string) => void;
  /** <option> / <optgroup>, как у нативного select */
  children: ReactNode;
  /** Классы кнопки-триггера (рамка, высота, ширина) */
  className?: string;
  /** Иконка или подпись слева от значения внутри триггера */
  leading?: ReactNode;
  /** Текст значения в триггере; по умолчанию — подпись выбранного варианта */
  display?: ReactNode;
  valueClassName?: string;
  contentClassName?: string;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
};

const triggerBaseClass =
  "group/select relative flex cursor-pointer items-center gap-1.5 text-left text-sm text-ink outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export function DropdownSelect({
  value,
  onChange,
  children,
  className,
  leading,
  display,
  valueClassName,
  contentClassName,
  ariaLabel,
  id,
  disabled,
  invalid,
  autoFocus,
}: DropdownSelectProps) {
  const items = parseItems(children);
  const selected = findOption(items, value);

  return (
    <SelectPrimitive.Root
      value={encode(value)}
      onValueChange={(next) => onChange(decode(next))}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        autoFocus={autoFocus}
        className={cn(triggerBaseClass, className)}
      >
        {leading}
        <span className={cn("min-w-0 flex-1 truncate", valueClassName)}>
          {display ?? selected?.label ?? value}
        </span>
        <ChevronDown
          aria-hidden
          className="pointer-events-none size-4 shrink-0 text-ink-muted transition-transform group-data-[state=open]/select:rotate-180"
        />
      </SelectPrimitive.Trigger>
      <SelectContent className={contentClassName}>
        {items.map((item, index) =>
          item.kind === "group" ? (
            <SelectGroup key={`group-${item.label}-${index}`}>
              <SelectLabel>{item.label}</SelectLabel>
              {item.options.map((option) => (
                <SelectItem key={option.value} value={encode(option.value)} disabled={option.disabled}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ) : (
            <SelectItem key={item.value} value={encode(item.value)} disabled={item.disabled}>
              {item.label}
            </SelectItem>
          ),
        )}
      </SelectContent>
    </SelectPrimitive.Root>
  );
}
