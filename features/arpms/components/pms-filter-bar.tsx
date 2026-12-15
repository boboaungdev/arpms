"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Calendar } from "lucide-react"

import { GroupedUnitOptions } from "@/features/arpms/components/grouped-unit-options"
import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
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
            className={`inline-flex h-11 items-center px-4 text-sm font-bold sm:px-5 sm:text-base ${
              recordType === "all"
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            {typeLabels.all}
          </Link>
          <Link
            href={buildHref({ type: "income" })}
            className={`inline-flex h-11 items-center px-4 text-sm font-bold sm:px-5 sm:text-base ${
              recordType === "income"
                ? "bg-emerald-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            {typeLabels.income}
          </Link>
          <Link
            href={buildHref({ type: "expense" })}
            className={`inline-flex h-11 items-center px-4 text-sm font-bold sm:px-5 sm:text-base ${
              recordType === "expense"
                ? "bg-red-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            {typeLabels.expense}
          </Link>
          <Link
            href={buildHref({ type: "commission" })}
            className={`inline-flex h-11 items-center px-4 text-sm font-bold sm:px-5 sm:text-base ${
              recordType === "commission"
                ? "bg-amber-600 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            {typeLabels.commission}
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
            className={`inline-flex h-10 items-center px-3.5 text-sm font-bold ${
              period.mode === "all" && !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            ALL DATES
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
            className={`inline-flex h-10 items-center px-3.5 text-sm font-bold ${
              period.mode === "monthly" &&
              period.yearMonth === thisMonthYm &&
              !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            THIS MONTH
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
            className={`inline-flex h-10 items-center px-3.5 text-sm font-bold ${
              isTodayPreset && !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            TODAY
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
            CUSTOM DATE
          </button>

          <select
            aria-label="Filter by flat"
            value={selectedUnitId}
            onChange={(e) => push(buildHref({ unit: e.target.value || undefined }))}
            className="h-10 w-full border-2 border-slate-400 bg-white px-3 text-sm font-bold text-slate-900 sm:w-auto sm:min-w-44"
          >
            <option value="">All Flats</option>
            <GroupedUnitOptions properties={properties} units={units} />
          </select>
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
            <label
              htmlFor="pms-custom-from"
              className="block text-xs font-bold uppercase text-slate-700"
            >
              From Date
            </label>
            <input
              id="pms-custom-from"
              name="from"
              type="date"
              defaultValue={filterFrom}
              required
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="pms-custom-to"
              className="block text-xs font-bold uppercase text-slate-700"
            >
              To Date
            </label>
            <input
              id="pms-custom-to"
              name="to"
              type="date"
              defaultValue={filterTo}
              required
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold text-slate-900"
            />
          </div>

          <button
            type="submit"
            className="h-11 w-full bg-blue-700 px-6 text-base font-bold text-white hover:bg-blue-800"
          >
            APPLY DATES
          </button>
        </form>
      ) : null}
    </div>
  )
}
