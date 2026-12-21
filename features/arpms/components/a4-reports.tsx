"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, Download, Printer } from "lucide-react"

import {
  PmsFilterBar,
  type PmsRecordType,
} from "@/features/arpms/components/pms-filter-bar"
import type { Property, RentalUnit } from "@/features/arpms/types/domain"
import { type ResolvedPeriodRange } from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export type PrintRecordType = PmsRecordType

function formatLocalPcDateTime(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now)
  const map: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value
  }
  const hour = map.hour === "24" ? "00" : (map.hour ?? "00")
  return `${map.day ?? "01"}/${map.month ?? "01"}/${map.year ?? "1970"} ${hour}:${map.minute ?? "00"}`
}

let localPrintSnapshot = ""
const localPrintListeners = new Set<() => void>()
let localPrintTimer: ReturnType<typeof setInterval> | null = null

function subscribeLocalPrintClock(listener: () => void) {
  localPrintListeners.add(listener)
  if (!localPrintTimer && typeof window !== "undefined") {
    localPrintSnapshot = formatLocalPcDateTime()
    localPrintTimer = setInterval(() => {
      const next = formatLocalPcDateTime()
      if (next !== localPrintSnapshot) {
        localPrintSnapshot = next
        localPrintListeners.forEach((fn) => fn())
      }
    }, 5000)
  }
  return () => {
    localPrintListeners.delete(listener)
    if (localPrintListeners.size === 0 && localPrintTimer) {
      clearInterval(localPrintTimer)
      localPrintTimer = null
    }
  }
}

export function PrintedLocalTimestamp({
  fallbackText,
}: {
  fallbackText: string
}) {
  const value = React.useSyncExternalStore(
    subscribeLocalPrintClock,
    () => {
      if (typeof window === "undefined") return fallbackText
      const next = formatLocalPcDateTime()
      localPrintSnapshot = next
      return next
    },
    () => fallbackText
  )

  return <>{value}</>
}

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
      <style>{`@media print { @page { size: A4 portrait; margin: 11mm 12mm 16mm 12mm; @bottom-right { content: "Page " counter(page) " of " counter(pages); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9pt; font-weight: 700; color: #374151; } } }`}</style>

      {/* Non-Print Header */}
      <div className="no-print space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100 sm:h-11 sm:px-5 sm:text-base"
            >
              <ArrowLeft className="size-4 sm:size-5" />
              HOME
            </Link>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              PRINT
            </h1>
          </div>

          {canPrint ? (
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <a
                href={exportHref}
                download
                className="inline-flex h-10 items-center justify-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100 sm:h-11 sm:text-base"
              >
                <Download className="size-4 sm:size-5" />
                CSV
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-10 items-center justify-center gap-2 bg-slate-900 px-5 text-sm font-bold text-white hover:bg-slate-800 sm:h-11 sm:px-6 sm:text-base"
              >
                <Printer className="size-4 sm:size-5" />
                PRINT
              </button>
            </div>
          ) : null}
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

      {/* White Paper Preview */}
      <div className="a4-stage print-reset-layout bg-slate-200/70 p-2 sm:p-4 lg:flex lg:justify-center print:block print:overflow-visible print:bg-white print:p-0">
        <div className="print-reset-layout a4-zoom-frame mx-auto w-full lg:w-auto">
          {children}
        </div>
      </div>
    </div>
  )
}
