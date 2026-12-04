import Link from "next/link"
import { cn } from "cn"

import { ScrollArea } from "@/components/ui/scroll-area"
import type { MonthlyReportModel } from "@/features/arpms/types/ledger"
import { getUkTaxYearMonths } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export function MonthlyReportView({
  report,
  currentQuery,
  printMode = false,
}: {
  report: MonthlyReportModel
  currentQuery?: Record<string, string | undefined>
  printMode?: boolean
}) {
  const months = getUkTaxYearMonths(report.taxYear.startDate)

  return (
    <div className="space-y-4">
      {!printMode ? (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border border-border bg-muted/30 p-2.5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Select Month (Financial Year {report.taxYear.label} · Apr–Mar)
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {months.map((m) => {
                const active = m.yearMonth === report.yearMonth
                return (
                  <Link
                    key={m.yearMonth}
                    href={buildConsoleHref("/reports", currentQuery ?? {}, {
                      template: "monthly",
                      month: m.yearMonth,
                    })}
                    className={cn(
                      "border px-2 py-1 font-mono text-[11px] transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {m.monthName.slice(0, 3)} {String(m.year).slice(-2)}
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="text-right font-mono text-xs">
            <div className="text-[10px] uppercase text-muted-foreground">
              Collection Rate ({report.monthLabel})
            </div>
            <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
              {report.totals.collectionRatePct}%
            </div>
          </div>
        </div>
      ) : null}

      {printMode ? (
        <div className="border border-neutral-400 bg-white">
          <MonthlyReportTable report={report} printMode />
        </div>
      ) : (
        <ScrollArea
          orientation="horizontal"
          className="border border-neutral-300 dark:border-border"
        >
          <MonthlyReportTable report={report} printMode={false} />
        </ScrollArea>
      )}
    </div>
  )
}

function MonthlyReportTable({
  report,
  printMode,
}: {
  report: MonthlyReportModel
  printMode: boolean
}) {
  return (
    <table className="a4-table w-full border-collapse text-[11px]">
      <thead>
        <tr
          className={
            printMode
              ? "border-b-2 border-neutral-800 bg-white text-neutral-900"
              : "border-b border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-border dark:bg-muted dark:text-foreground"
          }
        >
          <th className="px-2 py-1.5 text-left">Property</th>
          <th className="px-2 py-1.5 text-left">Unit</th>
          <th className="px-2 py-1.5 text-right">Monthly Rent (PCM)</th>
          <th className="px-2 py-1.5 text-left">Tenant</th>
          <th className="px-2 py-1.5 text-right">Expected Rent</th>
          <th className="px-2 py-1.5 text-right">Vacancy Loss (Void)</th>
          <th className="px-2 py-1.5 text-right">Collected</th>
          <th className="px-2 py-1.5 text-right">Rent Balance</th>
        </tr>
      </thead>
      <tbody>
        {report.rows.map((row) => (
          <tr
            key={row.unit.id}
            className={
              printMode
                ? "border-b border-neutral-300 bg-white text-neutral-900"
                : "border-b border-neutral-200 dark:border-border/60"
            }
          >
            <td className="px-2 py-1 font-medium">{row.property.name}</td>
            <td className="px-2 py-1">{row.unit.unitLabel}</td>
            <td className="px-2 py-1 text-right font-mono tabular-nums">
              {formatMoneyFromGbp(
                Math.round((row.weeklyRentMinorGbp * 52) / 12)
              )}
            </td>
            <td className="px-2 py-1">
              {row.isVacantInMonth ? (
                <span
                  className={
                    printMode
                      ? "font-mono text-amber-800"
                      : "font-mono text-amber-600 dark:text-amber-400"
                  }
                >
                  Vacant (Void)
                </span>
              ) : (
                row.tenantDisplay
              )}
            </td>
            <td className="px-2 py-1 text-right font-mono tabular-nums">
              {formatMoneyFromGbp(row.occupiedExpectedMinorGbp)}
            </td>
            <td
              className={
                printMode
                  ? "px-2 py-1 text-right font-mono text-amber-800 tabular-nums"
                  : "px-2 py-1 text-right font-mono text-amber-600 tabular-nums dark:text-amber-400"
              }
            >
              {row.voidExpectedMinorGbp > 0
                ? formatMoneyFromGbp(row.voidExpectedMinorGbp)
                : "—"}
            </td>
            <td
              className={
                printMode
                  ? "px-2 py-1 text-right font-mono font-semibold text-emerald-800 tabular-nums"
                  : "px-2 py-1 text-right font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400"
              }
            >
              {formatMoneyFromGbp(row.collectedMinorGbp)}
            </td>
            <td
              className={cn(
                "px-2 py-1 text-right font-mono tabular-nums",
                row.rentDiffMinorGbp > 0
                  ? printMode
                    ? "text-emerald-800"
                    : "text-emerald-700 dark:text-emerald-400"
                  : row.rentDiffMinorGbp < 0
                    ? printMode
                      ? "text-rose-700"
                      : "text-rose-600 dark:text-rose-400"
                    : "text-neutral-600"
              )}
            >
              {formatMoneyFromGbp(row.rentDiffMinorGbp, { signed: true })}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr
          className={
            printMode
              ? "border-t-2 border-neutral-900 bg-white font-semibold text-neutral-950"
              : "border-t-2 border-neutral-800 bg-neutral-100 font-semibold dark:border-foreground dark:bg-muted"
          }
        >
          <td colSpan={4} className="px-2 py-2">
            TOTAL COLLECTED vs EXPECTED ({report.monthLabel})
          </td>
          <td className="px-2 py-2 text-right font-mono tabular-nums">
            {formatMoneyFromGbp(report.totals.occupiedExpectedMinorGbp)}
          </td>
          <td
            className={
              printMode
                ? "px-2 py-2 text-right font-mono text-amber-800 tabular-nums"
                : "px-2 py-2 text-right font-mono text-amber-600 tabular-nums dark:text-amber-400"
            }
          >
            {formatMoneyFromGbp(report.totals.voidExpectedMinorGbp)}
          </td>
          <td
            className={
              printMode
                ? "px-2 py-2 text-right font-mono text-emerald-800 tabular-nums"
                : "px-2 py-2 text-right font-mono text-emerald-700 tabular-nums dark:text-emerald-400"
            }
          >
            {formatMoneyFromGbp(report.totals.collectedMinorGbp)}
          </td>
          <td className="px-2 py-2 text-right font-mono tabular-nums">
            {report.totals.collectionRatePct}%
          </td>
        </tr>
      </tfoot>
    </table>
  )
}
