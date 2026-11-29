import type { ReportBundle } from "@/features/reports/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function PnlTemplate({ bundle }: { bundle: ReportBundle }) {
  const { currency, fxRates, totals, incomeBreakdown, expenseBreakdown } =
    bundle
  const fmt = (minor: number) => formatMoneyFromGbp(minor, currency, fxRates)

  const preOpenNotes = bundle.businesses.filter(
    (b) => b.openedDuringOrAfterRange
  )

  return (
    <div className="space-y-4">
      {preOpenNotes.length > 0 ? (
        <div className="border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-[10px] text-neutral-700">
          <strong>Open Date Note:</strong>{" "}
          {preOpenNotes
            .map(
              (b) =>
                `${b.business.code} (${b.business.name}) opened on ${formatDisplayDate(
                  b.business.openDate
                )} (${b.daysInRange} active days in range)`
            )
            .join(" · ")}
        </div>
      ) : null}

      {/* Executive P&L KPI Strip */}
      <div className="a4-avoid-break grid grid-cols-4 gap-2">
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Total Income (+)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-emerald-700 tabular-nums">
            {fmt(totals.incomeMinorGbp)}
          </div>
        </div>
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Total Expenses (-)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-rose-700 tabular-nums">
            {fmt(totals.expenseMinorGbp)}
          </div>
        </div>
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Operating Profit (Pre-Tax)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-neutral-900 tabular-nums">
            {fmt(totals.operatingProfitMinorGbp)}
          </div>
        </div>
        <div className="border border-neutral-900 bg-neutral-900 p-2 text-white">
          <div className="text-[9px] uppercase text-neutral-300">
            Net Profit ({totals.netMarginPct}%)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold tabular-nums">
            {fmt(totals.netProfitMinorGbp)}
          </div>
        </div>
      </div>

      {/* Section A: Income (+) */}
      <div>
        <h3 className="mb-1 border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
          A. Revenue / Income (+)
        </h3>
        <table className="a4-table w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-left text-[10px] uppercase text-neutral-600">
              <th className="px-2 py-1.5">Income Category</th>
              <th className="px-2 py-1.5 text-right">Entries</th>
              <th className="px-2 py-1.5 text-right">% of Income</th>
              <th className="px-2 py-1.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {incomeBreakdown.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-2 py-3 text-neutral-500">
                  No income entries recorded in this duration.
                </td>
              </tr>
            ) : (
              incomeBreakdown.map((row) => (
                <tr key={row.categoryId} className="border-b border-neutral-200">
                  <td className="px-2 py-1.5 font-medium">
                    {row.categoryName}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    {row.entryCount}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    {row.shareOfIncomePct}%
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono font-medium tabular-nums">
                    {fmt(row.totalMinorGbp)}
                  </td>
                </tr>
              ))
            )}
            <tr className="border-t-2 border-neutral-800 bg-neutral-50 font-bold">
              <td className="px-2 py-1.5" colSpan={3}>
                Total Gross Income (+)
              </td>
              <td className="px-2 py-1.5 text-right font-mono tabular-nums text-emerald-700">
                {fmt(totals.incomeMinorGbp)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section B: Unified Expenses (-) */}
      <div>
        <h3 className="mb-1 border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
          B. Expenses &amp; Outflows (-)
        </h3>
        <table className="a4-table w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-left text-[10px] uppercase text-neutral-600">
              <th className="px-2 py-1.5">Expense Category</th>
              <th className="px-2 py-1.5 text-right">Entries</th>
              <th className="px-2 py-1.5 text-right">% of Expenses</th>
              <th className="px-2 py-1.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {expenseBreakdown.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-2 py-3 text-neutral-500">
                  No expense entries recorded in this duration.
                </td>
              </tr>
            ) : (
              expenseBreakdown.map((row) => (
                <tr key={row.categoryId} className="border-b border-neutral-200">
                  <td className="px-2 py-1.5 font-medium">
                    {row.categoryName}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    {row.entryCount}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    {row.shareOfExpensePct}%
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono font-medium tabular-nums">
                    {fmt(row.totalMinorGbp)}
                  </td>
                </tr>
              ))
            )}
            <tr className="border-t-2 border-neutral-800 bg-neutral-50 font-bold">
              <td className="px-2 py-1.5" colSpan={3}>
                Total Expenses (-)
              </td>
              <td className="px-2 py-1.5 text-right font-mono tabular-nums text-rose-700">
                -{fmt(totals.expenseMinorGbp)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section C: Net Profit Summary */}
      <div className="a4-avoid-break border-2 border-neutral-900 p-3">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider">
          C. Profit &amp; Loss Reconciliation
        </h3>
        <div className="space-y-1.5 text-[11px]">
          <div className="flex justify-between">
            <span>Total Income (+)</span>
            <span className="font-mono tabular-nums">
              {fmt(totals.incomeMinorGbp)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Less: Operating Expenses (Excl. Tax)</span>
            <span className="font-mono tabular-nums">
              -{fmt(totals.operatingExpenseMinorGbp)}
            </span>
          </div>
          <div className="flex justify-between border-t border-neutral-300 pt-1 font-semibold">
            <span>Operating Profit (Before Tax)</span>
            <span className="font-mono tabular-nums">
              {fmt(totals.operatingProfitMinorGbp)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Less: Tax &amp; Statutory Filings</span>
            <span className="font-mono tabular-nums">
              -{fmt(totals.taxExpenseMinorGbp)}
            </span>
          </div>
          <div className="flex justify-between border-t-2 border-neutral-900 pt-1.5 text-sm font-bold">
            <span>NET PROFIT AFTER ALL EXPENSES ({totals.netMarginPct}%)</span>
            <span className="font-mono tabular-nums">
              {fmt(totals.netProfitMinorGbp)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
