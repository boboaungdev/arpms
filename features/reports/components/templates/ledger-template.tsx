import type { ReportBundle } from "@/features/reports/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function LedgerTemplate({ bundle }: { bundle: ReportBundle }) {
  const { chronologicalEntries, totals, currency, fxRates } = bundle
  const fmt = (minor: number) => formatMoneyFromGbp(minor, currency, fxRates)

  return (
    <div className="space-y-4">
      <div className="a4-avoid-break grid grid-cols-3 gap-2 border border-neutral-300 bg-neutral-50 p-2 text-[10.5px]">
        <div>
          Total Entries in Range:{" "}
          <strong className="font-mono">{chronologicalEntries.length}</strong>
        </div>
        <div className="text-center">
          Income (+):{" "}
          <strong className="font-mono text-emerald-700">
            {fmt(totals.incomeMinorGbp)}
          </strong>
        </div>
        <div className="text-right">
          Expense (-):{" "}
          <strong className="font-mono text-rose-700">
            -{fmt(totals.expenseMinorGbp)}
          </strong>
        </div>
      </div>

      <table className="a4-table w-full border-collapse text-[10px]">
        <thead>
          <tr className="border-b-2 border-neutral-800 bg-neutral-100 text-left text-[9px] uppercase text-neutral-600">
            <th className="px-1.5 py-1.5">Date</th>
            <th className="px-1.5 py-1.5">Unit</th>
            <th className="px-1.5 py-1.5">Type</th>
            <th className="px-1.5 py-1.5">Category</th>
            <th className="px-1.5 py-1.5">Description &amp; Notes</th>
            <th className="px-1.5 py-1.5 text-right">+ Income</th>
            <th className="px-1.5 py-1.5 text-right">- Expense</th>
          </tr>
        </thead>
        <tbody>
          {chronologicalEntries.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-2 py-4 text-center text-neutral-500">
                No entries or notes found inside this date range.
              </td>
            </tr>
          ) : (
            chronologicalEntries.map(({ entry, businessCode, categoryName }) => (
              <tr key={entry.id} className="border-b border-neutral-200 align-top">
                <td className="px-1.5 py-1.5 font-mono whitespace-nowrap">
                  {formatDisplayDate(entry.entryDate)}
                </td>
                <td className="px-1.5 py-1.5 font-mono">{businessCode}</td>
                <td className="px-1.5 py-1.5 uppercase">
                  {entry.entryKind}
                </td>
                <td className="px-1.5 py-1.5 text-neutral-600">
                  {categoryName}
                </td>
                <td className="px-1.5 py-1.5">
                  <div className="font-medium text-neutral-900">
                    {entry.title}
                  </div>
                  {entry.noteText || entry.metadata.staffName || entry.metadata.referenceNo ? (
                    <div className="text-[9px] text-neutral-500">
                      {[
                        entry.metadata.staffName
                          ? `Staff: ${entry.metadata.staffName}`
                          : null,
                        entry.metadata.policyNumber
                          ? `Policy: ${entry.metadata.policyNumber}`
                          : null,
                        entry.metadata.referenceNo
                          ? `Ref: ${entry.metadata.referenceNo}`
                          : null,
                        entry.noteText || null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  ) : null}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono tabular-nums text-emerald-700">
                  {entry.entryKind === "income"
                    ? fmt(entry.amountMinorGbp)
                    : ""}
                </td>
                <td className="px-1.5 py-1.5 text-right font-mono tabular-nums text-rose-700">
                  {entry.entryKind === "expense"
                    ? fmt(entry.amountMinorGbp)
                    : ""}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
