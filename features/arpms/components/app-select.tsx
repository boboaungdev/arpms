"use client"

import * as React from "react"
import { cn } from "cn"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const EMPTY_SENTINEL = "__empty__"

export type AppSelectSize = "sm" | "default" | "pms" | "pms-md" | "pms-sm"

export interface AppSelectOption {
  value: string
  label: string
  selectedLabel?: string
  icon?: React.ReactNode
}

export interface AppSelectGroup {
  label: string
  options: AppSelectOption[]
}

export interface AppSelectProps {
  id?: string
  ariaLabel?: string
  name?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  options?: AppSelectOption[]
  groups?: AppSelectGroup[]
  placeholder?: string
  disabled?: boolean
  required?: boolean
  size?: AppSelectSize
  leadingIcon?: React.ReactNode
  wrapperClassName?: string
  triggerClassName?: string
  contentClassName?: string
  align?: "start" | "center" | "end"
}

function toInternal(val: string | undefined): string {
  if (val === undefined || val === "") return EMPTY_SENTINEL
  return val
}

function toExternal(val: string | null): string {
  if (val === null || val === EMPTY_SENTINEL) return ""
  return val
}

const TRIGGER_VARIANT_CLASSES: Record<AppSelectSize, string> = {
  sm: "w-full bg-background text-xs font-normal",
  default: "w-full bg-background text-xs font-normal",
  pms: "h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900 hover:border-slate-500 focus-visible:border-blue-700 focus-visible:ring-2 focus-visible:ring-blue-700/20 disabled:bg-slate-100",
  "pms-md":
    "h-11 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900 hover:border-slate-500 focus-visible:border-blue-700 focus-visible:ring-2 focus-visible:ring-blue-700/20 disabled:bg-slate-100",
  "pms-sm":
    "h-10 w-full border-2 border-slate-400 bg-white px-3 text-sm font-bold text-slate-900 hover:border-slate-500 focus-visible:border-blue-700 focus-visible:ring-2 focus-visible:ring-blue-700/20 disabled:bg-slate-100",
}

export function AppSelect({
  id,
  ariaLabel,
  name,
  value,
  defaultValue,
  onValueChange,
  options = [],
  groups = [],
  placeholder = "Select option...",
  disabled = false,
  required = false,
  size = "default",
  leadingIcon,
  wrapperClassName,
  triggerClassName,
  contentClassName,
  align = "start",
}: AppSelectProps) {
  const isPms = size === "pms" || size === "pms-md" || size === "pms-sm"

  const allOptions = React.useMemo(
    () => [...options, ...groups.flatMap((g) => g.options)],
    [options, groups]
  )

  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = React.useState<string | undefined>(
    () => defaultValue
  )

  const fallbackExternal = defaultValue ?? allOptions[0]?.value ?? ""
  const currentExternal = isControlled
    ? value
    : internalValue !== undefined &&
        allOptions.some((o) => o.value === internalValue)
      ? internalValue
      : fallbackExternal

  const matchedOption = allOptions.find((o) => o.value === currentExternal)
  const currentInternal = matchedOption
    ? toInternal(currentExternal)
    : undefined

  const selectedLabel =
    matchedOption?.selectedLabel ?? matchedOption?.label ?? ""

  function handleChange(next: string | null) {
    const ext = toExternal(next)
    if (!isControlled) {
      setInternalValue(ext)
    }
    onValueChange?.(ext)
  }

  const itemClassName = isPms
    ? cn(
        "pr-9 pl-3 font-semibold text-slate-900 focus:bg-blue-700 focus:text-white focus:**:text-white data-selected:bg-blue-50 data-selected:font-bold data-selected:text-blue-900 focus:data-selected:bg-blue-700 focus:data-selected:text-white",
        size === "pms-sm" ? "py-2 text-sm" : "py-2.5 text-base"
      )
    : undefined

  const labelClassName = isPms
    ? "sticky top-0 z-10 border-b border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-extrabold tracking-wider text-slate-800 uppercase"
    : "bg-muted/60 px-2 py-1 text-[10px] font-semibold tracking-wider text-foreground/80 uppercase"

  const activeIcon = matchedOption?.icon ?? leadingIcon

  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      {name || required ? (
        <input
          type="text"
          name={name}
          tabIndex={-1}
          aria-hidden="true"
          required={required}
          disabled={disabled}
          value={currentExternal}
          onChange={() => {}}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
        />
      ) : null}

      <Select
        value={currentInternal ?? null}
        onValueChange={handleChange}
        disabled={disabled || allOptions.length === 0}
      >
        <SelectTrigger
          id={id}
          aria-label={ariaLabel}
          size={size}
          className={cn(TRIGGER_VARIANT_CLASSES[size], triggerClassName)}
        >
          {activeIcon ? (
            <span
              className={cn(
                "inline-flex shrink-0 items-center",
                isPms ? "text-slate-600" : "text-muted-foreground"
              )}
            >
              {activeIcon}
            </span>
          ) : null}
          <SelectValue placeholder={placeholder}>
            {matchedOption ? (
              <span className="truncate">{selectedLabel}</span>
            ) : (
              <span
                className={cn(
                  "truncate",
                  isPms
                    ? "font-semibold text-slate-500"
                    : "text-muted-foreground"
                )}
              >
                {placeholder}
              </span>
            )}
          </SelectValue>
        </SelectTrigger>

        <SelectContent
          align={align}
          alignItemWithTrigger={false}
          className={cn(
            "min-w-[200px]",
            isPms && "border-2 border-slate-400 bg-white shadow-xl ring-0",
            contentClassName
          )}
        >
          {options.length > 0 ? (
            <SelectGroup>
              {options.map((opt) => (
                <SelectItem
                  key={toInternal(opt.value)}
                  value={toInternal(opt.value)}
                  className={itemClassName}
                >
                  {opt.icon ? (
                    <span className="inline-flex shrink-0 items-center">
                      {opt.icon}
                    </span>
                  ) : null}
                  <span>{opt.label}</span>
                </SelectItem>
              ))}
            </SelectGroup>
          ) : null}

          {groups.map((grp, idx) =>
            grp.options.length > 0 ? (
              <React.Fragment key={grp.label}>
                {options.length > 0 || idx > 0 ? <SelectSeparator /> : null}
                <SelectGroup>
                  <SelectLabel className={labelClassName}>
                    {grp.label}
                  </SelectLabel>
                  {grp.options.map((opt) => (
                    <SelectItem
                      key={toInternal(opt.value)}
                      value={toInternal(opt.value)}
                      className={itemClassName}
                    >
                      {opt.icon ? (
                        <span className="inline-flex shrink-0 items-center">
                          {opt.icon}
                        </span>
                      ) : null}
                      <span>{opt.label}</span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              </React.Fragment>
            ) : null
          )}
        </SelectContent>
      </Select>
    </div>
  )
}
