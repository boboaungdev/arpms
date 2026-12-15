"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, Download, Printer, Receipt } from "lucide-react"

import {
  PmsFilterBar,
  type PmsRecordType,
} from "@/features/arpms/components/pms-filter-bar"
import type { Property, RentalUnit } from "@/features/arpms/types/domain"
import { type ResolvedPeriodRange } from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export type PrintRecordType = PmsRecordType

export function ArpmsReportToolbar({
  recordType,
  period,
  properties,
  units,
  selectedUnitId,
  canPrint,
  children,
}: {
  recordType: PrintRecordType
  period: ResolvedPeriodRange
  properties: Property[]
  units: RentalUnit[]
  selectedUnitId: string
  canPrint: boolean
  children: React.ReactNode
}) {
  const printInc = recordType === "expense" ? "0" : "1"
  const printExp =
    recordType === "income" || recordType === "commission" ? "0" : "1"
  const commOnly = recordType === "commission" ? "1" : undefined

  const exportHref = buildConsoleHref("/api/export/cashbook", {
    scope: selectedUnitId ? `unit:${selectedUnitId}` : "all",
    mode: period.mode,
    month: period.yearMonth,
    from: period.startDate,
    to: period.endDate,
    inc: printInc,
    exp: printExp,
    tax: "0",
    commOnly,
  })

  return (
    <div className="print-reset-layout space-y-5">
      <style>{`@media print { @page { size: A4 portrait; margin: 11mm 12mm; } }`}</style>

      {/* Non-Print Header */}
      <div className="no-print space-y-4">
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

        <PmsFilterBar
          basePath="/reports"
          recordType={recordType}
          typeLabels={{
            all: "ALL",
            income: "INCOME",
            expense: "EXPENSE",
            commission: "COMMISSION",
          }}
          period={period}
          properties={properties}
          units={units}
          selectedUnitId={selectedUnitId}
        />
      </div>

      {/* A4 White Paper Preview */}
      <div className="a4-stage print-reset-layout flex justify-center overflow-x-auto bg-slate-200/70 py-4 print:block print:overflow-visible print:bg-white print:p-0">
        <div className="print-reset-layout a4-zoom-frame">{children}</div>
      </div>
    </div>
  )
}
