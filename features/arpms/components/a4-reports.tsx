"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Building2, CalendarRange, Check, Download, Printer, ZoomIn } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { AppSelect } from "@/features/arpms/components/app-select"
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
    ...[currentYearNum, currentYearNum - 1, currentYearNum - 2, currentYearNum - 3].map(
      (yr) => ({
        value: String(yr),
        label: `Calendar Year ${yr}`,
      })
    ),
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
    { key: "inc", label: "Income", active: options.includeIncome },
    { key: "exp", label: "Expenses", active: options.includeExpense },
    { key: "tax", label: "Tax", active: options.includeTax },
  ]

  const sectionToggleItems: Array<{
    key: "cats" | "props" | "items" | "notes" | "meta"
    label: string
    active: boolean
  }> = [
    {
      key: "cats",
      label: "Category Summary",
      active: options.showCategories,
    },
    {
      key: "props",
      label: "Property Table",
      active: options.showPropertyBreakdown,
    },
    {
      key: "items",
      label: "Itemized List",
      active: options.showItemized,
    },
    {
      key: "notes",
      label: "Ref & Notes",
      active: options.showNotes,
    },
    { key: "meta", label: "Recorded By", active: options.showRecordedBy },
  ]

  const presets: Array<{
    id: string
    label: string
    active: boolean
    params: Record<string, string>
  }> = [
    {
      id: "all",
      label: "Contain All",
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
      label: "Income Only",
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
      label: "Expenses Only",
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
      label: "Tax Only",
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
      label: "Expenses & Tax",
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
    <div className="print-reset-layout space-y-4">
      <style>{`@media print { @page { size: A4 ${options.orientation}; margin: 11mm 12mm; } }`}</style>
      <div className="no-print space-y-3 border border-border bg-card p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-sm font-semibold">
              Business A4 Print Studio ({options.orientation === "landscape" ? "297mm × 210mm" : "210mm × 297mm"})
            </h1>
            <p className="text-[11px] text-muted-foreground">
              Choose Monthly, Weekly, Yearly, or any Custom Date Range and toggle
              the exact sections you want on A4 PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 border border-border bg-muted/40 p-0.5 text-[11px]">
              <ZoomIn className="ml-1.5 size-3 text-muted-foreground" />
              {(["75", "90", "100"] as const).map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setZoom(pct)}
                  className={cn(
                    "px-2 py-1 font-mono transition-colors",
                    zoom === pct
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {pct}%
                </button>
              ))}
            </div>

            {canPrint ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={<a href={exportHref} download />}
                >
                  <Download className="size-3.5" />
                  Export CSV
                </Button>
                <Button size="sm" onClick={() => window.print()}>
                  <Printer className="size-3.5" />
                  Print A4 / Save PDF
                </Button>
              </div>
            ) : (
              <span className="inline-flex h-7 items-center border border-border bg-muted px-2 font-mono text-[11px] text-muted-foreground">
                View Only (Printing disabled for Viewer)
              </span>
            )}
          </div>
        </div>

        {/* Templates */}
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {ARPMS_REPORT_TEMPLATES.map((tpl) => {
            const selected = tpl.id === activeTemplate
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => pushParams({ template: tpl.id })}
                className={cn(
                  "border px-2.5 py-2 text-left transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:bg-muted/60"
                )}
              >
                <div className="text-[11px] font-semibold">{tpl.shortLabel}</div>
                <div
                  className={cn(
                    "mt-0.5 line-clamp-2 text-[10px]",
                    selected
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground"
                  )}
                >
                  {tpl.description}
                </div>
              </button>
            )
          })}
        </div>

        {/* Flexible Date Window Controls */}
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <CalendarRange className="size-3.5" />
            Date Range:
          </span>

          <AppSelect
            size="sm"
            value={period.mode}
            onValueChange={(nextMode) =>
              pushParams({ mode: nextMode as PeriodMode })
            }
            triggerClassName="w-fit min-w-[130px]"
            options={[
              { value: "monthly", label: "Monthly" },
              { value: "weekly", label: "Weekly (7 Days)" },
              { value: "yearly", label: "Yearly" },
              { value: "custom", label: "Custom Dates" },
              { value: "all", label: "All Dates" },
            ]}
          />

          {period.mode === "monthly" ? (
            <Input
              type="month"
              value={period.yearMonth}
              onChange={(e) => {
                if (e.target.value) {
                  pushParams({ mode: "monthly", month: e.target.value })
                }
              }}
              className="h-7 w-40 font-mono text-xs"
            />
          ) : null}

          {period.mode === "weekly" ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">Week of:</span>
              <Input
                type="date"
                value={period.weekStart}
                onChange={(e) => {
                  if (e.target.value) {
                    pushParams({ mode: "weekly", week: e.target.value })
                  }
                }}
                className="h-7 w-36 font-mono text-xs"
              />
            </div>
          ) : null}

          {period.mode === "yearly" ? (
            <AppSelect
              size="sm"
              value={period.yearValue}
              onValueChange={(val) => pushParams({ mode: "yearly", year: val })}
              triggerClassName="w-fit min-w-[180px]"
              options={yearOptions}
            />
          ) : null}

          {period.mode === "custom" ? (
            <form
              key={`${period.startDate}-${period.endDate}`}
              onSubmit={applyCustomDates}
              className="flex flex-wrap items-center gap-1.5"
            >
              <Input
                ref={fromRef}
                type="date"
                aria-label="From date"
                defaultValue={period.startDate}
                className="h-7 w-36 font-mono text-xs"
              />
              <span className="text-xs text-muted-foreground">→</span>
              <Input
                ref={toRef}
                type="date"
                aria-label="To date"
                defaultValue={period.endDate}
                className="h-7 w-36 font-mono text-xs"
              />
              <Button type="submit" size="xs" variant="outline">
                Apply
              </Button>
            </form>
          ) : null}

          <div
            role="group"
            aria-label="Page orientation"
            className="ml-auto inline-flex items-center border border-border bg-muted/40 p-0.5 text-[11px]"
          >
            {(["portrait", "landscape"] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => pushParams({ orient: o })}
                className={cn(
                  "px-2 py-0.5 capitalize transition-colors",
                  options.orientation === o
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {o}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Print Style Presets + Section Toggles + Signatories */}
        {isFinancialTemplate ? (
          <div className="space-y-2 border-t border-border pt-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                  Print Style:
                </span>
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => pushParams(preset.params)}
                    className={cn(
                      "inline-flex h-6 items-center border px-2.5 text-[11px] font-medium transition-colors",
                      preset.active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {activeTemplate === "pnl_statement" ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                    Types:
                  </span>
                  {typeToggleItems.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        pushParams({ [item.key]: item.active ? "0" : "1" })
                      }
                      className={cn(
                        "inline-flex h-6 items-center gap-1 border px-2 text-[11px] transition-colors",
                        item.active
                          ? "border-primary bg-primary/10 font-medium text-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-muted"
                      )}
                    >
                      <Check
                        className={cn(
                          "size-3",
                          item.active ? "opacity-100" : "opacity-25"
                        )}
                      />
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                  Sections:
                </span>
                {sectionToggleItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      pushParams({ [item.key]: item.active ? "0" : "1" })
                    }
                    className={cn(
                      "inline-flex h-6 items-center gap-1 border px-2 text-[11px] transition-colors",
                      item.active
                        ? "border-primary bg-primary/10 font-medium text-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <Check
                      className={cn(
                        "size-3",
                        item.active ? "opacity-100" : "opacity-25"
                      )}
                    />
                    {item.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={applySignatories}
                className="flex flex-wrap items-center gap-2 text-xs"
              >
                <Input
                  ref={prepRef}
                  defaultValue={preparedBy}
                  placeholder="Prepared by"
                  className="h-7 w-36 text-xs"
                />
                <Input
                  ref={apprRef}
                  defaultValue={approvedBy}
                  placeholder="Approved by"
                  className="h-7 w-36 text-xs"
                />
                <Button type="submit" size="xs" variant="outline">
                  Update Signatories
                </Button>
                {canPrint ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    nativeButton={false}
                    render={<Link href="/settings#company" />}
                  >
                    <Building2 className="size-3" />
                    Edit Letterhead
                  </Button>
                ) : null}
              </form>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5">
            <form
              onSubmit={applySignatories}
              className="flex flex-wrap items-center gap-2 text-xs"
            >
              <Input
                ref={prepRef}
                defaultValue={preparedBy}
                placeholder="Prepared by"
                className="h-7 w-36 text-xs"
              />
              <Input
                ref={apprRef}
                defaultValue={approvedBy}
                placeholder="Approved by"
                className="h-7 w-36 text-xs"
              />
              <Button type="submit" size="xs" variant="outline">
                Update Signatories
              </Button>
              {canPrint ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  nativeButton={false}
                  render={<Link href="/settings#company" />}
                >
                  <Building2 className="size-3" />
                  Edit Letterhead
                </Button>
              ) : null}
            </form>
          </div>
        )}
      </div>

      <ScrollArea
        orientation="horizontal"
        className="a4-stage print-reset-layout bg-muted/40 print:bg-white"
        contentClassName="flex justify-center py-4 print:block print:p-0"
      >
        <div
          className="print-reset-layout a4-zoom-frame"
          style={{
            zoom: zoom === "100" ? 1 : Number(zoom) / 100,
          }}
        >
          {isNavigating ? <A4SheetSkeleton /> : children}
        </div>
      </ScrollArea>
    </div>
  )
}
