import type { ReportBundle } from "@/features/reports/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function ConsolidatedTemplate({ bundle }: { bundle: ReportBundle }) {
  const { currency, fxRates, businesses, buildingRollups, totals } = bundle
  const fmt = (minor: number) => formatMoneyFromGbp(minor, currency, fxRates)

  return (
    <div className="space-y-5">
      <div>
        <h3 className="mb-1 border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
          1. Business-by-Business Financial Performance
        </h3>
        <table className="a4-table w-full border-collapse text-[10.5px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-left text-[9.5px] uppercase text-neutral-600">
              <th className="px-1.5 py-1.5">Code</th>
              <th className="px-1.5 py-1.5">Business &amp; Location</th>
              <th className="px-1.5 py-1.5">Open Date</th>
              <th className="px-1.5 py-1.5 text-right">+ Income</th>
              <th className="px-1.5 py-1.5 text-right">- Expense</th>
              <th className="px-1.5 py-1.5 text-right">Net Profit</th>
              <th className="px-1.5 py-1.5 text-right">Margin</th>
            </tr>
          </thead>
          <tbody>
            {businesses.map((perf) => (
              <tr
                key={perf.business.id}
                className="border-b border-neutral-200"
              >
                <td className="px-1.5 py-1.5 font-mono font-semibold">
                  {perf.business.code}
                </td>
                <td className="px-1.5 py-1.5">
                  <div className="font-semibold text-neutral-900">
                    {perf.business.name}
                  </div>
                  <div className="text-[9.5px] text-neutral-500">
                    {perf.location.locationPath}
                  </div>
                </td>
                <td className="px-1.5 py-1.5 font-mono whitespace-nowrap">
                  {formatDisplayDate(perf.business.openDate)}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono tabular-nums text-emerald-700">
                  {fmt(perf.incomeMinorGbp)}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono tabular-nums text-rose-700">
                  {fmt(perf.expenseMinorGbp)}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono font-semibold tabular-nums">
                  {fmt(perf.netProfitMinorGbp)}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono">
                  {perf.netMarginPct}%
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-neutral-900 bg-neutral-100 font-bold">
              <td colSpan={3} className="px-1.5 py-2 uppercase">
                Consolidated Total ({businesses.length} Units)
              </td>
              <td className="px-1.5 py-2 text-right font-mono tabular-nums text-emerald-700">
                {fmt(totals.incomeMinorGbp)}
              </td>
              <td className="px-1.5 py-2 text-right font-mono tabular-nums text-rose-700">
                {fmt(totals.expenseMinorGbp)}
              </td>
              <td className="px-1.5 py-2 text-right font-mono tabular-nums">
                {fmt(totals.netProfitMinorGbp)}
              </td>
              <td className="px-1.5 py-2 text-right font-mono">
                {totals.netMarginPct}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Building & Address Rollup */}
      <div className="a4-avoid-break">
        <h3 className="mb-1 border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
          2. Grouped by Address &amp; Building
        </h3>
        <table className="a4-table w-full border-collapse text-[10.5px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-left text-[9.5px] uppercase text-neutral-600">
              <th className="px-1.5 py-1.5">Address &amp; Building</th>
              <th className="px-1.5 py-1.5">Occupied Rooms / Businesses</th>
              <th className="px-1.5 py-1.5 text-right">+ Income</th>
              <th className="px-1.5 py-1.5 text-right">- Expense</th>
              <th className="px-1.5 py-1.5 text-right">Building Net</th>
            </tr>
          </thead>
          <tbody>
            {buildingRollups.map((rollup) => (
              <tr key={rollup.building.id} className="border-b border-neutral-200">
                <td className="px-1.5 py-1.5">
                  <div className="font-semibold">
                    {rollup.address.label} · {rollup.building.code}
                  </div>
                  <div className="text-[9.5px] text-neutral-500">
                    {rollup.address.street}, {rollup.address.city}
                  </div>
                </td>
                <td className="px-1.5 py-1.5 text-[10px]">
                  {rollup.businesses
                    .map(
                      (b) => `${b.location.room.roomNumber} (${b.business.code})`
                    )
                    .join(", ")}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono tabular-nums">
                  {fmt(rollup.incomeMinorGbp)}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono tabular-nums">
                  {fmt(rollup.expenseMinorGbp)}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono font-bold tabular-nums">
                  {fmt(rollup.netProfitMinorGbp)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
