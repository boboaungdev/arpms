import * as React from "react"
import type { YearEndSummaryModel } from "@/features/arpms/types"
import { formatMoneyFromGbp } from "@/lib/format/money"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"

export function YearEndSummaryView({
  summary,
  currency,
  fxRates,
}: {
  summary: YearEndSummaryModel
  currency: CurrencyCode
  fxRates: FxRates
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2 border border-neutral-300 bg-neutral-50 p-3 text-[11px] dark:border-border dark:bg-muted/30">
        <div>
          <div className="text-[9px] uppercase text-neutral-500">
            Total Scheduled Rent
          </div>
          <div className="font-mono text-sm font-bold tabular-nums">
            {formatMoneyFromGbp(
              summary.totals.totalScheduledMinorGbp,
              currency,
              fxRates
            )}
          </div>
        </div>
        <div>
          <div className="text-[9px] uppercase text-neutral-500">
            Total Collected
          </div>
          <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatMoneyFromGbp(
              summary.totals.collectedMinorGbp,
              currency,
              fxRates
            )}{" "}
            <span className="text-[11px]">
              ({summary.totals.collectionRatePct}%)
            </span>
          </div>
        </div>
        <div>
          <div className="text-[9px] uppercase text-neutral-500">
            Void Loss (Empty)
          </div>
          <div className="font-mono text-sm font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {formatMoneyFromGbp(
              summary.totals.voidLossMinorGbp,
              currency,
              fxRates
            )}
          </div>
        </div>
        <div>
          <div className="text-[9px] uppercase text-neutral-500">
            Active Arrears
          </div>
          <div className="font-mono text-sm font-bold text-rose-600 tabular-nums dark:text-rose-400">
            -
            {formatMoneyFromGbp(
              summary.totals.activeArrearsMinorGbp,
              currency,
              fxRates
            )}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border border-neutral-300 dark:border-border">
        <table className="a4-table w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-border dark:bg-muted dark:text-foreground">
              <th className="px-2 py-1.5 text-left">Property / Unit</th>
              <th className="px-2 py-1.5 text-center">Wks</th>
              <th className="px-2 py-1.5 text-right">Rent Scheduled</th>
              <th className="px-2 py-1.5 text-right">Collected</th>
              <th className="px-2 py-1.5 text-right">Empty (Void)</th>
              <th className="px-2 py-1.5 text-right">Active Arrears</th>
              <th className="px-2 py-1.5 text-right">Coll %</th>
            </tr>
          </thead>
          <tbody>
            {summary.groups.map((grp) => (
              <React.Fragment key={grp.groupKey}>
                <tr
                  className="border-b border-neutral-300 bg-neutral-50 font-semibold dark:border-border dark:bg-muted/50"
                >
                  <td colSpan={2} className="px-2 py-1.5 text-[10px] tracking-wider">
                    {grp.groupLabel}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {formatMoneyFromGbp(
                      grp.totalScheduledMinorGbp,
                      currency,
                      fxRates
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-emerald-700 tabular-nums dark:text-emerald-400">
                    {formatMoneyFromGbp(
                      grp.collectedMinorGbp,
                      currency,
                      fxRates
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-amber-600 tabular-nums dark:text-amber-400">
                    {grp.voidLossMinorGbp > 0
                      ? formatMoneyFromGbp(
                          grp.voidLossMinorGbp,
                          currency,
                          fxRates
                        )
                      : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-rose-600 tabular-nums dark:text-rose-400">
                    {grp.activeArrearsMinorGbp > 0
                      ? `-${formatMoneyFromGbp(
                          grp.activeArrearsMinorGbp,
                          currency,
                          fxRates
                        )}`
                      : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {grp.collectionRatePct}%
                  </td>
                </tr>

                {grp.rows.map((row) => (
                  <tr
                    key={row.unit.id}
                    className="border-b border-neutral-200 dark:border-border/50"
                  >
                    <td className="px-2 py-1 pl-4">
                      <span className="font-medium">{row.unit.displayName}</span>{" "}
                      <span className="text-[10px] text-neutral-500">
                        ({row.currentTenantDisplay})
                      </span>
                    </td>
                    <td className="px-2 py-1 text-center font-mono text-[10px]">
                      {row.weeksGenerated}
                    </td>
                    <td className="px-2 py-1 text-right font-mono tabular-nums">
                      {formatMoneyFromGbp(
                        row.totalScheduledExpectedMinorGbp,
                        currency,
                        fxRates
                      )}
                    </td>
                    <td className="px-2 py-1 text-right font-mono tabular-nums">
                      {formatMoneyFromGbp(
                        row.collectedMinorGbp,
                        currency,
                        fxRates
                      )}
                    </td>
                    <td className="px-2 py-1 text-right font-mono text-amber-600 tabular-nums dark:text-amber-400">
                      {row.voidLossMinorGbp > 0
                        ? formatMoneyFromGbp(
                            row.voidLossMinorGbp,
                            currency,
                            fxRates
                          )
                        : "—"}
                    </td>
                    <td className="px-2 py-1 text-right font-mono text-rose-600 tabular-nums dark:text-rose-400">
                      {row.activeArrearsMinorGbp > 0
                        ? `-${formatMoneyFromGbp(
                            row.activeArrearsMinorGbp,
                            currency,
                            fxRates
                          )}`
                        : "—"}
                    </td>
                    <td className="px-2 py-1 text-right font-mono tabular-nums">
                      {row.collectionRatePct}%
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
