"use client"

import { Calendar, ListFilter } from "lucide-react"

import { AppSelect } from "@/features/arpms/components/app-select"
import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import { buildConsoleHref } from "@/lib/format/url"

export function PmsHomeFilter({
  mode,
  month,
  monthOptions,
  activeLabel,
}: {
  mode: "monthly" | "all"
  month: string
  monthOptions: Array<{ value: string; label: string }>
  activeLabel: string
}) {
  const { push } = useConsoleNavigation()

  return (
    <div className="flex flex-col gap-3 border-2 border-slate-300 bg-white p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <AppSelect
          ariaLabel="Home summary filter period"
          value={mode}
          onValueChange={(nextMode) => {
            if (nextMode === "all") {
              push(buildConsoleHref("/", { mode: "all" }))
            } else {
              push(buildConsoleHref("/", { mode: "monthly", month }))
            }
          }}
          size="pms-sm"
          leadingIcon={<Calendar className="size-4 text-blue-700" />}
          wrapperClassName="w-full sm:w-44"
          options={[
            {
              value: "monthly",
              label: "MONTHLY",
              icon: <Calendar className="size-4 text-blue-700" />,
            },
            {
              value: "all",
              label: "ALL DATES",
              icon: <ListFilter className="size-4 text-emerald-700" />,
            },
          ]}
        />

        {mode === "monthly" ? (
          <AppSelect
            ariaLabel="Select month"
            value={month}
            onValueChange={(nextMonth) => {
              push(
                buildConsoleHref("/", {
                  mode: "monthly",
                  month: nextMonth,
                })
              )
            }}
            size="pms-sm"
            leadingIcon={<Calendar className="size-4 text-slate-600" />}
            wrapperClassName="w-full sm:w-52"
            options={monthOptions.map((opt) => ({
              value: opt.value,
              label: opt.label,
              icon: <Calendar className="size-4 text-blue-700" />,
            }))}
          />
        ) : null}
      </div>

      <div className="flex items-center gap-2 font-mono text-xs font-bold text-slate-700 uppercase sm:text-sm">
        <span className="border border-slate-300 bg-slate-100 px-2.5 py-1">
          {activeLabel}
        </span>
      </div>
    </div>
  )
}
