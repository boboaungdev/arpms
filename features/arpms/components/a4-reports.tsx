"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  Building2,
  CalendarRange,
  Check,
  Download,
  Printer,
} from "lucide-react"

import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import { A4SheetSkeleton } from "@/features/arpms/components/page-skeletons"
import type { TaxYear } from "@/features/arpms/types/domain"
import {
  ARPMS_REPORT_TEMPLATES,
  type ArpmsReportTemplateId,
} from "@/features/arpms/types/reports"
import type { PeriodMode, ResolvedPeriodRange } from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export interface ReportPrintOptions {
  includeIncome: boolean
  includeExpense: boolean
  includeTax: boolean
  showCategories: boolean
  showPropertyBreakdown: boolean
  showItemized: boolean
  showNotes: boolean
  showRecordedBy: boolean
  orientation: "portrait" | "landscape"
}

export function ArpmsReportToolbar({
  activeTemplate,
  period,
  taxYears,
  options,
  preparedBy,
  approvedBy,
  canPrint,
  children,
}: {
  activeTemplate: ArpmsReportTemplateId
  period: ResolvedPeriodRange
  taxYears: TaxYear[]
  options: ReportPrintOptions
  preparedBy: string
  approvedBy: string
  canPrint: boolean
  children: React.ReactNode
}) {
  const { isNavigating, push } = useConsoleNavigation()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [zoom, setZoom] = React.useState<"75" | "90" | "100">("100")
  const fromRef = React.useRef<HTMLInputElement>(null)
  const toRef = React.useRef<HTMLInputElement>(null)
  const prepRef = React.useRef<HTMLInputElement>(null)
  const apprRef = React.useRef<HTMLInputElement>(null)

  function pushParams(updates: Record<string, string | undefined>) {
    const current: Record<string, string | undefined> = {}
    searchParams.forEach((v, k) => {
      current[k] = v
    })
    push(buildConsoleHref(pathname, current, updates))
  }

  function applyCustomDates(e: React.FormEvent) {
    e.preventDefault()
    pushParams({
      mode: "custom",
      from: fromRef.current?.value || undefined,
      to: toRef.current?.value || undefined,
    })
  }

  function applySignatories(e: React.FormEvent) {
    e.preventDefault()
    pushParams({
      preparedBy: prepRef.current?.value.trim() || undefined,
      approvedBy: apprRef.current?.value.trim() || undefined,
    })
  }

  const currentYearNum = new Date().getFullYear()
  const yearOptions = [
    ...taxYears.map((ty) => ({ value: ty.id, label: `${ty.label} (Tax Year)` })),
    ...[
      currentYearNum,
      currentYearNum - 1,
      currentYearNum - 2,
      currentYearNum - 3,
    ].map((yr) => ({
      value: String(yr),
      label: `Calendar Year ${yr}`,
    })),
  ]

  const isFinancialTemplate =
    activeTemplate === "pnl_statement" ||
    activeTemplate === "income_ledger" ||
    activeTemplate === "expense_tax" ||
    activeTemplate === "full_pack"

  const typeToggleItems: Array<{
    key: "inc" | "exp" | "tax"
    label: string
    active: boolean
  }> = [
    { key: "inc", label: "INCOME", active: options.includeIncome },
    { key: "exp", label: "EXPENSES", active: options.includeExpense },
    { key: "tax", label: "TAX", active: options.includeTax },
  ]

  const sectionToggleItems: Array<{
    key: "cats" | "props" | "items" | "notes" | "meta"
    label: string
    active: boolean
  }> = [
    { key: "cats", label: "CATEGORIES", active: options.showCategories },
    {
      key: "props",
      label: "PROPERTY TABLE",
      active: options.showPropertyBreakdown,
    },
    { key: "items", label: "ITEM LIST", active: options.showItemized },
    { key: "notes", label: "NOTES", active: options.showNotes },
    { key: "meta", label: "USER NAME", active: options.showRecordedBy },
  ]

  const presets: Array<{
    id: string
    label: string
    active: boolean
    activeBg: string
    params: Record<string, string>
  }> = [
    {
      id: "all",
      label: "CONTAIN ALL",
      activeBg: "bg-blue-700 text-white",
      active:
        activeTemplate === "pnl_statement" &&
        options.includeIncome &&
        options.includeExpense &&
        options.includeTax &&
        options.showCategories &&
        options.showPropertyBreakdown &&
        options.showItemized,
      params: {
        template: "pnl_statement",
        inc: "1",
        exp: "1",
        tax: "1",
        cats: "1",
        props: "1",
        items: "1",
      },
    },
    {
      id: "income_only",
      label: "INCOME ONLY",
      activeBg: "bg-emerald-700 text-white",
      active:
        (activeTemplate === "pnl_statement" ||
          activeTemplate === "income_ledger") &&
        options.includeIncome &&
        !options.includeExpense &&
        !options.includeTax,
      params: {
        template: "pnl_statement",
        inc: "1",
        exp: "0",
        tax: "0",
      },
    },
    {
      id: "expense_only",
      label: "EXPENSES ONLY",
      activeBg: "bg-red-700 text-white",
      active:
        activeTemplate === "pnl_statement" &&
        !options.includeIncome &&
        options.includeExpense &&
        !options.includeTax,
      params: {
        template: "pnl_statement",
        inc: "0",
        exp: "1",
        tax: "0",
      },
    },
    {
      id: "tax_only",
      label: "TAX ONLY",
      activeBg: "bg-amber-600 text-white",
      active:
        activeTemplate === "pnl_statement" &&
        !options.includeIncome &&
        !options.includeExpense &&
        options.includeTax,
      params: {
        template: "pnl_statement",
        inc: "0",
        exp: "0",
        tax: "1",
      },
    },
    {
      id: "expense_tax",
      label: "EXPENSES & TAX",
      activeBg: "bg-slate-800 text-white",
      active:
        (activeTemplate === "pnl_statement" ||
          activeTemplate === "expense_tax") &&
        !options.includeIncome &&
        options.includeExpense &&
        options.includeTax,
      params: {
        template: "pnl_statement",
        inc: "0",
        exp: "1",
        tax: "1",
      },
    },
  ]

  const exportHref = buildConsoleHref("/api/export/cashbook", {
    scope: searchParams.get("scope") ?? undefined,
    mode: period.mode,
    month: period.yearMonth,
    week: period.weekStart,
    year: period.yearValue,
    from: period.startDate,
    to: period.endDate,
    inc: options.includeIncome ? "1" : "0",
    exp: options.includeExpense ? "1" : "0",
    tax: options.includeTax ? "1" : "0",
  })

  return (
    <div className="print-reset-layout space-y-5">
      <style>{`@media print { @page { size: A4 ${options.orientation}; margin: 11mm 12mm; } }`}</style>

      <div className="no-print space-y-4 border-2 border-slate-300 bg-white p-4">
        {/* Top Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 border-2 border-slate-400 bg-white px-5 text-base font-bold text-slate-900 hover:bg-slate-100"
            >
              <ArrowLeft className="size-5" />
              HOME
            </Link>
            <h1 className="text-2xl font-bold text-slate-900">PRINT A4</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center border-2 border-slate-300 bg-slate-100 p-0.5">
              {(["75", "90", "100"] as const).map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setZoom(pct)}
                  className={`h-9 px-3 font-mono text-sm font-bold transition-colors ${
                    zoom === pct
                      ? "bg-blue-700 text-white"
                      : "text-slate-700 hover:text-slate-900"
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>

            {canPrint ? (
              <>
                <a
                  href={exportHref}
                  download
                  className="inline-flex h-11 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-base font-bold text-slate-900 hover:bg-slate-100"
                >
                  <Download className="size-5" />
                  CSV
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-11 items-center gap-2 bg-slate-900 px-6 text-base font-bold text-white hover:bg-slate-800"
                >
                  <Printer className="size-5" />
                  PRINT A4 / SAVE PDF
                </button>
              </>
            ) : null}
          </div>
        </div>

        {/* Report Type Buttons */}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ARPMS_REPORT_TEMPLATES.map((tpl) => {
            const selected = tpl.id === activeTemplate
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => pushParams({ template: tpl.id })}
                className={`border-2 px-4 py-3 text-left text-base font-bold transition-colors ${
                  selected
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100"
                }`}
              >
                {tpl.shortLabel}
              </button>
            )
          })}
        </div>

        {/* Date Filter Row */}
        <div className="flex flex-wrap items-center gap-3 border-t-2 border-slate-200 pt-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold uppercase text-slate-700">
            <CalendarRange className="size-4" />
            Date:
          </span>

          <select
            aria-label="Date range mode"
            value={period.mode}
            onChange={(e) => pushParams({ mode: e.target.value as PeriodMode })}
            className="h-10 border-2 border-slate-400 bg-white px-3 text-sm font-bold text-slate-900"
          >
            <option value="all">ALL DATES</option>
            <option value="monthly">MONTHLY</option>
            <option value="weekly">WEEKLY</option>
            <option value="yearly">YEARLY</option>
            <option value="custom">CUSTOM DATES</option>
          </select>

          {period.mode === "monthly" ? (
            <input
              type="month"
              value={period.yearMonth}
              onChange={(e) => {
                if (e.target.value) {
                  pushParams({ mode: "monthly", month: e.target.value })
                }
              }}
              className="h-10 border-2 border-slate-400 bg-white px-3 font-mono text-sm font-bold text-slate-900"
            />
          ) : null}

          {period.mode === "weekly" ? (
            <input
              type="date"
              value={period.weekStart}
              onChange={(e) => {
                if (e.target.value) {
                  pushParams({ mode: "weekly", week: e.target.value })
                }
              }}
              className="h-10 border-2 border-slate-400 bg-white px-3 font-mono text-sm font-bold text-slate-900"
            />
          ) : null}

          {period.mode === "yearly" ? (
            <select
              aria-label="Select year"
              value={period.yearValue}
              onChange={(e) =>
                pushParams({ mode: "yearly", year: e.target.value })
              }
              className="h-10 border-2 border-slate-400 bg-white px-3 text-sm font-bold text-slate-900"
            >
              {yearOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : null}

          {period.mode === "custom" ? (
            <form
              key={`${period.startDate}-${period.endDate}`}
              onSubmit={applyCustomDates}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                ref={fromRef}
                type="date"
                aria-label="From date"
                defaultValue={period.startDate}
                className="h-10 border-2 border-slate-400 bg-white px-3 font-mono text-sm font-bold"
              />
              <span className="font-bold text-slate-600">→</span>
              <input
                ref={toRef}
                type="date"
                aria-label="To date"
                defaultValue={period.endDate}
                className="h-10 border-2 border-slate-400 bg-white px-3 font-mono text-sm font-bold"
              />
              <button
                type="submit"
                className="h-10 bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
              >
                APPLY
              </button>
            </form>
          ) : null}

          <div
            role="group"
            aria-label="Page orientation"
            className="ml-auto inline-flex border-2 border-slate-300 bg-slate-100 p-0.5"
          >
            {(["portrait", "landscape"] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => pushParams({ orient: o })}
                className={`h-9 px-3 text-xs font-bold uppercase transition-colors ${
                  options.orientation === o
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>

        {/* Print Style Presets + Sections + Signatories */}
        {isFinancialTemplate ? (
          <div className="space-y-3 border-t-2 border-slate-200 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => pushParams(preset.params)}
                    className={`inline-flex h-10 items-center px-4 text-sm font-bold transition-colors ${
                      preset.active
                        ? preset.activeBg
                        : "border-2 border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {activeTemplate === "pnl_statement" ? (
                <div className="flex flex-wrap items-center gap-2">
                  {typeToggleItems.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        pushParams({ [item.key]: item.active ? "0" : "1" })
                      }
                      className={`inline-flex h-9 items-center gap-1.5 border-2 px-3 text-xs font-bold ${
                        item.active
                          ? "border-blue-700 bg-blue-50 text-blue-900"
                          : "border-slate-300 bg-white text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <Check
                        className={`size-3.5 ${
                          item.active ? "opacity-100" : "opacity-20"
                        }`}
                      />
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {sectionToggleItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      pushParams({ [item.key]: item.active ? "0" : "1" })
                    }
                    className={`inline-flex h-9 items-center gap-1.5 border-2 px-3 text-xs font-bold ${
                      item.active
                        ? "border-slate-700 bg-slate-100 text-slate-900"
                        : "border-slate-300 bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <Check
                      className={`size-3.5 ${
                        item.active ? "opacity-100" : "opacity-20"
                      }`}
                    />
                    {item.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={applySignatories}
                className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center"
              >
                <input
                  ref={prepRef}
                  defaultValue={preparedBy}
                  placeholder="Prepared by"
                  className="h-10 w-full border-2 border-slate-400 bg-white px-2.5 text-sm font-medium sm:w-36"
                />
                <input
                  ref={apprRef}
                  defaultValue={approvedBy}
                  placeholder="Approved by"
                  className="h-10 w-full border-2 border-slate-400 bg-white px-2.5 text-sm font-medium sm:w-36"
                />
                <button
                  type="submit"
                  className="h-10 border-2 border-slate-400 bg-slate-100 px-3 text-sm font-bold text-slate-900 hover:bg-slate-200"
                >
                  UPDATE NAMES
                </button>
                {canPrint ? (
                  <Link
                    href="/settings#company"
                    className="inline-flex h-10 items-center gap-1.5 border-2 border-slate-400 bg-white px-3 text-sm font-bold text-slate-900 hover:bg-slate-100"
                  >
                    <Building2 className="size-4" />
                    LETTERHEAD
                  </Link>
                ) : null}
              </form>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t-2 border-slate-200 pt-3">
            <form
              onSubmit={applySignatories}
              className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center"
            >
              <input
                ref={prepRef}
                defaultValue={preparedBy}
                placeholder="Prepared by"
                className="h-10 w-full border-2 border-slate-400 bg-white px-2.5 text-sm font-medium sm:w-36"
              />
              <input
                ref={apprRef}
                defaultValue={approvedBy}
                placeholder="Approved by"
                className="h-10 w-full border-2 border-slate-400 bg-white px-2.5 text-sm font-medium sm:w-36"
              />
              <button
                type="submit"
                className="h-10 border-2 border-slate-400 bg-slate-100 px-3 text-sm font-bold text-slate-900 hover:bg-slate-200"
              >
                UPDATE NAMES
              </button>
              {canPrint ? (
                <Link
                  href="/settings#company"
                  className="inline-flex h-10 items-center gap-1.5 border-2 border-slate-400 bg-white px-3 text-sm font-bold text-slate-900 hover:bg-slate-100"
                >
                  <Building2 className="size-4" />
                  LETTERHEAD
                </Link>
              ) : null}
            </form>
          </div>
        )}
      </div>

      <div className="a4-stage print-reset-layout flex justify-center overflow-x-auto bg-slate-200/70 py-4 print:block print:overflow-visible print:bg-white print:p-0">
        <div
          className="print-reset-layout a4-zoom-frame"
          style={{
            zoom: zoom === "100" ? 1 : Number(zoom) / 100,
          }}
        >
          {isNavigating ? <A4SheetSkeleton /> : children}
        </div>
      </div>
    </div>
  )
}
