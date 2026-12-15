"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, Download, Printer, Receipt } from "lucide-react"

import type { RentalUnit } from "@/features/arpms/types/domain"
import {
  getCurrentYearMonth,
  getReferenceTodayIso,
  type ResolvedPeriodRange,
} from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export type PrintRecordType = "all" | "income" | "expense"

export function ArpmsReportToolbar({
  recordType,
  period,
  units,
  selectedUnitId,
  canPrint,
  children,
}: {
  recordType: PrintRecordType
  period: ResolvedPeriodRange
  units: RentalUnit[]
  selectedUnitId: string
  canPrint: boolean
  children: React.ReactNode
}) {
  const todayIso = getReferenceTodayIso()
  const thisMonthYm = getCurrentYearMonth()

  const filterFrom =
    period.mode === "all" ? `${thisMonthYm}-01` : period.startDate
  const filterTo = period.mode === "all" ? todayIso : period.endDate

  function buildReportHref(overrides: Record<string, string | undefined>) {
    return buildConsoleHref("/reports", {
      type: recordType,
      mode: period.mode,
      month: period.mode === "monthly" ? period.yearMonth : undefined,
      from: period.mode === "custom" ? period.startDate : undefined,
      to: period.mode === "custom" ? period.endDate : undefined,
      unit: selectedUnitId || undefined,
      ...overrides,
    })
  }

  const printInc = recordType === "expense" ? "0" : "1"
  const printExp = recordType === "income" ? "0" : "1"

  const exportHref = buildConsoleHref("/api/export/cashbook", {
    scope: selectedUnitId ? `unit:${selectedUnitId}` : "all",
    mode: period.mode,
    month: period.yearMonth,
    from: period.startDate,
    to: period.endDate,
    inc: printInc,
    exp: printExp,
    tax: "0",
  })

  return (
    <div className="print-reset-layout space-y-5">
      <style>{`@media print { @page { size: A4 portrait; margin: 11mm 12mm; } }`}</style>

      {/* Non-Print PMS Toolbar */}
      <div className="no-print space-y-4 border-2 border-slate-300 bg-white p-4">
        {/* Row 1: Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-base font-bold text-slate-900 hover:bg-slate-100 sm:px-5"
            >
              <ArrowLeft className="size-5" />
              HOME
            </Link>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              PRINT A4
            </h1>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <Link
              href={buildConsoleHref("/ledger", {
                type: recordType,
                mode: period.mode,
                month: period.mode === "monthly" ? period.yearMonth : undefined,
                from: period.mode === "custom" ? period.startDate : undefined,
                to: period.mode === "custom" ? period.endDate : undefined,
                unit: selectedUnitId || undefined,
              })}
              className="inline-flex h-11 items-center justify-center gap-2 border-2 border-blue-700 bg-white px-4 text-sm font-bold text-blue-800 hover:bg-blue-50 sm:text-base"
            >
              <Receipt className="size-5" />
              RECORDS
            </Link>

            {canPrint ? (
              <>
                <a
                  href={exportHref}
                  download
                  className="inline-flex h-11 items-center justify-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100 sm:text-base"
                >
                  <Download className="size-5" />
                  CSV
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="col-span-2 inline-flex h-12 items-center justify-center gap-2 bg-slate-900 px-6 text-base font-bold text-white hover:bg-slate-800 sm:col-span-1 sm:h-11"
                >
                  <Printer className="size-5" />
                  PRINT A4 / SAVE PDF
                </button>
              </>
            ) : null}
          </div>
        </div>

        {/* Row 2: Type Tabs & Quick Date Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-slate-200 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildReportHref({ type: "all" })}
              className={`inline-flex h-11 items-center px-4 text-sm font-bold sm:px-5 sm:text-base ${
                recordType === "all"
                  ? "bg-blue-700 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              ALL (INCOME &amp; EXPENSE)
            </Link>
            <Link
              href={buildReportHref({ type: "income" })}
              className={`inline-flex h-11 items-center px-4 text-sm font-bold sm:px-5 sm:text-base ${
                recordType === "income"
                  ? "bg-emerald-700 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              INCOME ONLY
            </Link>
            <Link
              href={buildReportHref({ type: "expense" })}
              className={`inline-flex h-11 items-center px-4 text-sm font-bold sm:px-5 sm:text-base ${
                recordType === "expense"
                  ? "bg-red-700 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              EXPENSE ONLY
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildReportHref({
                mode: "all",
                month: undefined,
                from: undefined,
                to: undefined,
              })}
              className={`inline-flex h-10 items-center px-4 text-sm font-bold ${
                period.mode === "all"
                  ? "bg-blue-700 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              ALL DATES
            </Link>
            <Link
              href={buildReportHref({
                mode: "monthly",
                month: thisMonthYm,
                from: undefined,
                to: undefined,
              })}
              className={`inline-flex h-10 items-center px-4 text-sm font-bold ${
                period.mode === "monthly" && period.yearMonth === thisMonthYm
                  ? "bg-blue-700 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              THIS MONTH
            </Link>
            <Link
              href={buildReportHref({
                mode: "custom",
                month: undefined,
                from: todayIso,
                to: todayIso,
              })}
              className={`inline-flex h-10 items-center px-4 text-sm font-bold ${
                period.mode === "custom" &&
                period.startDate === todayIso &&
                period.endDate === todayIso
                  ? "bg-blue-700 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              TODAY
            </Link>
          </div>
        </div>

        {/* Row 3: Custom Dates & Flat Filter */}
        <form
          key={`${recordType}-${period.mode}-${filterFrom}-${filterTo}-${selectedUnitId}`}
          action="/reports"
          method="get"
          className="grid grid-cols-1 gap-3 border-t-2 border-slate-200 pt-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        >
          <input type="hidden" name="type" value={recordType} />
          <input type="hidden" name="mode" value="custom" />
          <div>
            <label
              htmlFor="print-from"
              className="block text-xs font-bold uppercase text-slate-700"
            >
              From Date
            </label>
            <input
              id="print-from"
              name="from"
              type="date"
              defaultValue={filterFrom}
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold text-slate-900"
            />
          </div>
          <div>
            <label
              htmlFor="print-to"
              className="block text-xs font-bold uppercase text-slate-700"
            >
              To Date
            </label>
            <input
              id="print-to"
              name="to"
              type="date"
              defaultValue={filterTo}
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold text-slate-900"
            />
          </div>
          <div>
            <label
              htmlFor="print-unit"
              className="block text-xs font-bold uppercase text-slate-700"
            >
              Flat
            </label>
            <select
              id="print-unit"
              name="unit"
              defaultValue={selectedUnitId}
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
            >
              <option value="">All Flats</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="h-11 w-full bg-blue-700 px-6 text-base font-bold text-white hover:bg-blue-800"
          >
            APPLY FILTER
          </button>
        </form>
      </div>

      {/* A4 White Paper Preview */}
      <div className="a4-stage print-reset-layout flex justify-center overflow-x-auto bg-slate-200/70 py-4 print:block print:overflow-visible print:bg-white print:p-0">
        <div className="print-reset-layout a4-zoom-frame">{children}</div>
      </div>
    </div>
  )
}
