import Link from "next/link"
import { cn } from "cn"

import type { MonthlyReportModel } from "@/features/arpms/types"
import { getUkTaxYearMonths } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"

export function MonthlyReportView({
  report,
  currency,
  fxRates,
  currentQuery,
  printMode = false,
}: {
  report: MonthlyReportModel
  currency: CurrencyCode
  fxRates: FxRates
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
              Select Month ({report.taxYear.label} · Apr–Mar)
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

      <div className="overflow-x-auto border border-neutral-300 dark:border-border">
        <table className="a4-table w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-border dark:bg-muted dark:text-foreground">
              <th className="px-2 py-1.5 text-left">Property</th>
              <th className="px-2 py-1.5 text-left">Unit</th>
              <th className="px-2 py-1.5 text-right">Weekly</th>
              <th className="px-2 py-1.5 text-left">Tenant</th>
              <th className="px-2 py-1.5 text-center">Wks</th>
              <th className="px-2 py-1.5 text-right">Expected (Occ)</th>
              <th className="px-2 py-1.5 text-right">Void</th>
              <th className="px-2 py-1.5 text-right">Collected</th>
              <th className="px-2 py-1.5 text-right">Rent Diff</th>
            </tr>
          </thead>
          <tbody>
            {report.rows.map((row) => (
              <tr
                key={row.unit.id}
                className="border-b border-neutral-200 dark:border-border/60"
              >
                <td className="px-2 py-1 font-medium">{row.property.name}</td>
                <td className="px-2 py-1">{row.unit.unitLabel}</td>
                <td className="px-2 py-1 text-right font-mono tabular-nums">
                  {formatMoneyFromGbp(
                    row.weeklyRentMinorGbp,
                    currency,
                    fxRates
                  )}
                </td>
                <td className="px-2 py-1">
                  {row.isVacantInMonth ? (
                    <span className="font-mono text-amber-600 dark:text-amber-400">
                      Empty
                    </span>
                  ) : (
                    row.tenantDisplay
                  )}
                </td>
                <td className="px-2 py-1 text-center font-mono">
                  {row.weeksInMonth}
                </td>
                <td className="px-2 py-1 text-right font-mono tabular-nums">
                  {formatMoneyFromGbp(
                    row.occupiedExpectedMinorGbp,
                    currency,
                    fxRates
                  )}
                </td>
                <td className="px-2 py-1 text-right font-mono text-amber-600 tabular-nums dark:text-amber-400">
                  {row.voidExpectedMinorGbp > 0
                    ? formatMoneyFromGbp(
                        row.voidExpectedMinorGbp,
                        currency,
                        fxRates
                      )
                    : "—"}
                </td>
                <td className="px-2 py-1 text-right font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                  {formatMoneyFromGbp(
                    row.collectedMinorGbp,
                    currency,
                    fxRates
                  )}
                </td>
                <td
                  className={cn(
                    "px-2 py-1 text-right font-mono tabular-nums",
                    row.rentDiffMinorGbp > 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : row.rentDiffMinorGbp < 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-neutral-500"
                  )}
                >
                  {formatMoneyFromGbp(row.rentDiffMinorGbp, currency, fxRates, {
                    signed: true,
                  })}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-neutral-800 bg-neutral-100 font-semibold dark:border-foreground dark:bg-muted">
              <td colSpan={5} className="px-2 py-2">
                TOTAL REC&apos;D vs SCHEDULED ({report.monthLabel})
              </td>
              <td className="px-2 py-2 text-right font-mono tabular-nums">
                {formatMoneyFromGbp(
                  report.totals.occupiedExpectedMinorGbp,
                  currency,
                  fxRates
                )}
              </td>
              <td className="px-2 py-2 text-right font-mono text-amber-600 tabular-nums dark:text-amber-400">
                {formatMoneyFromGbp(
                  report.totals.voidExpectedMinorGbp,
                  currency,
                  fxRates
                )}
              </td>
              <td className="px-2 py-2 text-right font-mono text-emerald-700 tabular-nums dark:text-emerald-400">
                {formatMoneyFromGbp(
                  report.totals.collectedMinorGbp,
                  currency,
                  fxRates
                )}
              </td>
              <td className="px-2 py-2 text-right font-mono tabular-nums">
                {report.totals.collectionRatePct}%
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
