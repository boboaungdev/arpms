import type { ReportBundle } from "@/features/reports/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function PayrollTemplate({ bundle }: { bundle: ReportBundle }) {
  const { payrollEntries, staffRoster, totals, currency, fxRates } = bundle
  const fmt = (minor: number) => formatMoneyFromGbp(minor, currency, fxRates)

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1 flex items-center justify-between border-b border-neutral-800 pb-1">
          <h3 className="text-xs font-bold uppercase tracking-wider">
            1. Dated Staff Salary Disbursements
          </h3>
          <span className="font-mono text-xs font-bold">
            Total Paid: {fmt(totals.payrollTotalMinorGbp)}
          </span>
        </div>

        <table className="a4-table w-full border-collapse text-[10.5px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-left text-[9.5px] uppercase text-neutral-600">
              <th className="px-2 py-1.5">Pay Date</th>
              <th className="px-2 py-1.5">Business</th>
              <th className="px-2 py-1.5">Staff Member &amp; Role</th>
              <th className="px-2 py-1.5">Ref / Period</th>
              <th className="px-2 py-1.5 text-right">Amount Paid</th>
            </tr>
          </thead>
          <tbody>
            {payrollEntries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2 py-3 text-neutral-500">
                  No staff salary expenses logged inside this date range.
                </td>
              </tr>
            ) : (
              payrollEntries.map(({ entry, businessCode, businessName }) => (
                <tr key={entry.id} className="border-b border-neutral-200">
                  <td className="px-2 py-1.5 font-mono whitespace-nowrap">
                    {formatDisplayDate(entry.entryDate)}
                  </td>
                  <td className="px-2 py-1.5">
                    <span className="font-mono font-semibold">
                      {businessCode}
                    </span>{" "}
                    {businessName}
                  </td>
                  <td className="px-2 py-1.5">
                    <div className="font-medium">
                      {entry.metadata.staffName || entry.title}
                    </div>
                    {entry.metadata.staffRole ? (
                      <div className="text-[9.5px] text-neutral-500">
                        {entry.metadata.staffRole}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[9.5px] text-neutral-600">
                    {entry.metadata.referenceNo || "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono font-semibold tabular-nums">
                    {fmt(entry.amountMinorGbp)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="a4-avoid-break">
        <h3 className="mb-1 border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
          2. Active Staff Roster Reference (Monthly Base Salary)
        </h3>
        <table className="a4-table w-full border-collapse text-[10.5px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-left text-[9.5px] uppercase text-neutral-600">
              <th className="px-2 py-1">Name</th>
              <th className="px-2 py-1">Business</th>
              <th className="px-2 py-1">Role</th>
              <th className="px-2 py-1">Start Date</th>
              <th className="px-2 py-1 text-right">Monthly Base</th>
            </tr>
          </thead>
          <tbody>
            {staffRoster.map(({ staff, businessCode, businessName }) => (
              <tr key={staff.id} className="border-b border-neutral-200">
                <td className="px-2 py-1 font-medium">{staff.fullName}</td>
                <td className="px-2 py-1">
                  <span className="font-mono">{businessCode}</span>{" "}
                  {businessName}
                </td>
                <td className="px-2 py-1 text-neutral-600">{staff.role}</td>
                <td className="px-2 py-1 font-mono">
                  {formatDisplayDate(staff.startDate)}
                </td>
                <td className="px-2 py-1 text-right font-mono tabular-nums">
                  {fmt(staff.monthlyBaseMinorGbp)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
