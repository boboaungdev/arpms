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

export interface AppSelectOption {
  value: string
  label: string
  selectedLabel?: string
}

export interface AppSelectGroup {
  label: string
  options: AppSelectOption[]
}

export interface AppSelectProps {
  id?: string
  name?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  options?: AppSelectOption[]
  groups?: AppSelectGroup[]
  placeholder?: string
  disabled?: boolean
  size?: "sm" | "default"
  leadingIcon?: React.ReactNode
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

export function AppSelect({
  id,
  name,
  value,
  defaultValue,
  onValueChange,
  options = [],
  groups = [],
  placeholder = "Select option...",
  disabled = false,
  size = "default",
  leadingIcon,
  triggerClassName,
  contentClassName,
  align = "start",
}: AppSelectProps) {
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

  const currentInternal =
    allOptions.some((o) => o.value === currentExternal)
      ? toInternal(currentExternal)
      : undefined

  const matchedOption = allOptions.find((o) => o.value === currentExternal)
  const selectedLabel = matchedOption?.selectedLabel ?? matchedOption?.label ?? ""

  function handleChange(next: string | null) {
    const ext = toExternal(next)
    if (!isControlled) {
      setInternalValue(ext)
    }
    onValueChange?.(ext)
  }

  return (
    <>
      {name ? (
        <input type="hidden" name={name} value={currentExternal} />
      ) : null}

      <Select
        value={currentInternal}
        onValueChange={handleChange}
        disabled={disabled || allOptions.length === 0}
      >
        <SelectTrigger
          id={id}
          size={size}
          className={cn(
            "w-full bg-background text-xs font-normal",
            triggerClassName
          )}
        >
          {leadingIcon ? (
            <span className="inline-flex shrink-0 items-center text-muted-foreground">
              {leadingIcon}
            </span>
          ) : null}
          <SelectValue placeholder={placeholder}>
            {selectedLabel || placeholder}
          </SelectValue>
        </SelectTrigger>

        <SelectContent
          align={align}
          alignItemWithTrigger={false}
          className={cn("min-w-[200px]", contentClassName)}
        >
          {options.length > 0 ? (
            <SelectGroup>
              {options.map((opt) => (
                <SelectItem
                  key={toInternal(opt.value)}
                  value={toInternal(opt.value)}
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ) : null}

          {groups.map((grp, idx) =>
            grp.options.length > 0 ? (
              <React.Fragment key={grp.label}>
                {options.length > 0 || idx > 0 ? <SelectSeparator /> : null}
                <SelectGroup>
                  <SelectLabel className="bg-muted/60 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-foreground/80">
                    {grp.label}
                  </SelectLabel>
                  {grp.options.map((opt) => (
                    <SelectItem
                      key={toInternal(opt.value)}
                      value={toInternal(opt.value)}
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </React.Fragment>
            ) : null
          )}
        </SelectContent>
      </Select>
    </>
  )
}
