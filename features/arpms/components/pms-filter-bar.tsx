"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Calendar,
  Check,
  DoorOpen,
  ListFilter,
  MinusCircle,
  Percent,
  PlusCircle,
} from "lucide-react"

import { GroupedUnitOptions } from "@/features/arpms/components/grouped-unit-options"
import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import { PmsDateInput } from "@/features/arpms/components/pms-date-input"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import type { Property, RentalUnit } from "@/features/arpms/types/domain"
import {
  getCurrentYearMonth,
  getReferenceTodayIso,
  type ResolvedPeriodRange,
} from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export type PmsRecordType = "all" | "income" | "expense" | "commission"

export function PmsFilterBar({
  basePath,
  recordType,
  typeLabels,
  period,
  properties,
  units,
  selectedUnitId,
}: {
  basePath: "/ledger" | "/reports"
  recordType: PmsRecordType
  typeLabels: {
    all: string
    income: string
    expense: string
    commission: string
  }
  period: ResolvedPeriodRange
  properties: Property[]
  units: RentalUnit[]
  selectedUnitId: string
}) {
  const { push } = useConsoleNavigation()
  const searchParams = useSearchParams()

  const todayIso = getReferenceTodayIso()
  const thisMonthYm = getCurrentYearMonth()
  const customParam = searchParams.get("custom") === "1"

  const isTodayPreset =
    period.mode === "custom" &&
    period.startDate === todayIso &&
    period.endDate === todayIso &&
    !customParam

  const isCustomActive = period.mode === "custom" && !isTodayPreset
  const urlKey = `${period.mode}:${period.startDate}:${period.endDate}:${customParam}`

  const [customToggle, setCustomToggle] = React.useState<{
    key: string
    open: boolean
  } | null>(null)

  const customOpen =
    customToggle?.key === urlKey ? customToggle.open : isCustomActive

  const filterFrom =
    period.mode === "all" ? `${thisMonthYm}-01` : period.startDate
  const filterTo = period.mode === "all" ? todayIso : period.endDate

  const [customFrom, setCustomFrom] = React.useState(filterFrom)
  const [customTo, setCustomTo] = React.useState(filterTo)
  const [lastFilterKey, setLastFilterKey] = React.useState(
    `${filterFrom}:${filterTo}`
  )
  const filterRangeKey = `${filterFrom}:${filterTo}`
  if (filterRangeKey !== lastFilterKey) {
    setLastFilterKey(filterRangeKey)
    setCustomFrom(filterFrom)
    setCustomTo(filterTo)
  }

  function buildHref(overrides: Record<string, string | undefined>) {
    return buildConsoleHref(basePath, {
      type: recordType,
      mode: period.mode,
      month: period.mode === "monthly" ? period.yearMonth : undefined,
      from: period.mode === "custom" ? period.startDate : undefined,
      to: period.mode === "custom" ? period.endDate : undefined,
      custom: isCustomActive ? "1" : undefined,
      unit: selectedUnitId || undefined,
      page: undefined,
      ...overrides,
    })
  }

  return (
    <div className="space-y-3 border-2 border-slate-300 bg-white p-4">
      {/* Row 1: Type Tabs + Date Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildHref({ type: "all" })}
            className={`inline-flex h-11 items-center gap-1.5 px-4 text-sm font-bold sm:px-5 sm:text-base ${
              recordType === "all"
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <ListFilter className="size-4" />
            <span>{typeLabels.all}</span>
          </Link>
          <Link
            href={buildHref({ type: "income" })}
            className={`inline-flex h-11 items-center gap-1.5 px-4 text-sm font-bold sm:px-5 sm:text-base ${
              recordType === "income"
                ? "bg-emerald-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <PlusCircle className="size-4" />
            <span>{typeLabels.income}</span>
          </Link>
          <Link
            href={buildHref({ type: "expense" })}
            className={`inline-flex h-11 items-center gap-1.5 px-4 text-sm font-bold sm:px-5 sm:text-base ${
              recordType === "expense"
                ? "bg-red-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <MinusCircle className="size-4" />
            <span>{typeLabels.expense}</span>
          </Link>
          <Link
            href={buildHref({ type: "commission" })}
            className={`inline-flex h-11 items-center gap-1.5 px-4 text-sm font-bold sm:px-5 sm:text-base ${
              recordType === "commission"
                ? "bg-amber-600 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Percent className="size-4" />
            <span>{typeLabels.commission}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildHref({
              mode: "all",
              month: undefined,
              from: undefined,
              to: undefined,
              custom: undefined,
            })}
            onClick={() => setCustomToggle({ key: urlKey, open: false })}
            className={`inline-flex h-10 items-center gap-1.5 px-3.5 text-sm font-bold ${
              period.mode === "all" && !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Calendar className="size-4" />
            <span>ALL DATES</span>
          </Link>
          <Link
            href={buildHref({
              mode: "monthly",
              month: thisMonthYm,
              from: undefined,
              to: undefined,
              custom: undefined,
            })}
            onClick={() => setCustomToggle({ key: urlKey, open: false })}
            className={`inline-flex h-10 items-center gap-1.5 px-3.5 text-sm font-bold ${
              period.mode === "monthly" &&
              period.yearMonth === thisMonthYm &&
              !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Calendar className="size-4" />
            <span>THIS MONTH</span>
          </Link>
          <Link
            href={buildHref({
              mode: "custom",
              month: undefined,
              from: todayIso,
              to: todayIso,
              custom: undefined,
            })}
            onClick={() => setCustomToggle({ key: urlKey, open: false })}
            className={`inline-flex h-10 items-center gap-1.5 px-3.5 text-sm font-bold ${
              isTodayPreset && !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Calendar className="size-4" />
            <span>TODAY</span>
          </Link>
          <button
            type="button"
            onClick={() => setCustomToggle({ key: urlKey, open: !customOpen })}
            aria-expanded={customOpen}
            className={`inline-flex h-10 items-center gap-1.5 px-3.5 text-sm font-bold ${
              customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Calendar className="size-4" />
            <span>CUSTOM DATE</span>
          </button>

          <div className="relative flex w-full items-center sm:w-auto">
            <DoorOpen className="pointer-events-none absolute left-3 size-4 text-slate-600" />
            <select
              aria-label="Filter by flat"
              value={selectedUnitId}
              onChange={(e) =>
                push(buildHref({ unit: e.target.value || undefined }))
              }
              className="h-10 w-full border-2 border-slate-400 bg-white pr-3 pl-9 text-sm font-bold text-slate-900 sm:w-auto sm:min-w-44"
            >
              <option value="">All Flats</option>
              <GroupedUnitOptions properties={properties} units={units} />
            </select>
          </div>
        </div>
      </div>

      {/* Custom Date Inputs — Shown ONLY when CUSTOM DATE is active/open */}
      {customOpen ? (
        <form
          key={`${basePath}-${recordType}-${filterFrom}-${filterTo}-${selectedUnitId}`}
          action={basePath}
          method="get"
          className="grid grid-cols-1 gap-3 border-t-2 border-slate-200 pt-3 sm:grid-cols-3 lg:items-end"
        >
          <input type="hidden" name="type" value={recordType} />
          <input type="hidden" name="mode" value="custom" />
          <input type="hidden" name="custom" value="1" />
          {selectedUnitId ? (
            <input type="hidden" name="unit" value={selectedUnitId} />
          ) : null}

          <div>
            <PmsFieldLabel
              htmlFor="pms-custom-from"
              icon={Calendar}
              iconClassName="text-blue-700"
              className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-700"
            >
              From Date (DD/MM/YYYY)
            </PmsFieldLabel>
            <div className="mt-1">
              <PmsDateInput
                id="pms-custom-from"
                name="from"
                value={customFrom}
                onChange={setCustomFrom}
                disableFuture={false}
                required
                inputClassName="h-11"
              />
            </div>
          </div>

          <div>
            <PmsFieldLabel
              htmlFor="pms-custom-to"
              icon={Calendar}
              iconClassName="text-blue-700"
              className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-700"
            >
              To Date (DD/MM/YYYY)
            </PmsFieldLabel>
            <div className="mt-1">
              <PmsDateInput
                id="pms-custom-to"
                name="to"
                value={customTo}
                onChange={setCustomTo}
                disableFuture={false}
                required
                inputClassName="h-11"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!customFrom || !customTo}
            className="inline-flex h-11 w-full items-center justify-center gap-2 bg-blue-700 px-6 text-base font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check className="size-5" />
            <span>APPLY DATES</span>
          </button>
        </form>
      ) : null}
    </div>
  )
}
