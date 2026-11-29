import { RevenueCostSvgChart } from "@/features/dashboard/components/revenue-cost-svg-chart"
import type { ReportBundle } from "@/features/reports/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function ExecutiveTemplate({ bundle }: { bundle: ReportBundle }) {
  const {
    businesses,
    expenseBreakdown,
    noteEntries,
    totals,
    currency,
    fxRates,
  } = bundle
  const fmt = (minor: number) => formatMoneyFromGbp(minor, currency, fxRates)

  return (
    <div className="space-y-4">
      <div className="a4-avoid-break grid grid-cols-4 gap-2">
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Gross Income (+)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-emerald-700">
            {fmt(totals.incomeMinorGbp)}
          </div>
        </div>
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Total Expenses (-)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-rose-700">
            {fmt(totals.expenseMinorGbp)}
          </div>
        </div>
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Staff + Rent + Fire Ins.
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold">
            {fmt(
              totals.payrollTotalMinorGbp +
                totals.rentAndUtilitiesMinorGbp +
                totals.fireInsuranceMinorGbp
            )}
          </div>
        </div>
        <div className="border border-neutral-900 bg-neutral-900 p-2 text-white">
          <div className="text-[9px] uppercase text-neutral-300">
            Net Profit ({totals.netMarginPct}%)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold">
            {fmt(totals.netProfitMinorGbp)}
          </div>
        </div>
      </div>

      {/* Print-safe Vector SVG Charts */}
      <div className="a4-avoid-break">
        <RevenueCostSvgChart
          businesses={businesses}
          expenseDistribution={expenseBreakdown}
          currency={currency}
          fxRates={fxRates}
          printMode
        />
      </div>

      {/* Operational Notes & Field Logs */}
      <div>
        <h3 className="mb-1 border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
          Manager Operational Notes &amp; Remarks ({noteEntries.length})
        </h3>
        {noteEntries.length === 0 ? (
          <p className="py-2 text-neutral-500">
            No operational notes logged during this period.
          </p>
        ) : (
          <div className="space-y-1.5">
            {noteEntries.map(({ entry, businessCode, businessName }) => (
              <div
                key={entry.id}
                className="a4-avoid-break border border-neutral-300 px-2.5 py-1.5"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold">
                    [{businessCode}] {businessName} — {entry.title}
                  </span>
                  <span className="font-mono text-neutral-500">
                    {formatDisplayDate(entry.entryDate)}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-neutral-700">
                  {entry.noteText}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
