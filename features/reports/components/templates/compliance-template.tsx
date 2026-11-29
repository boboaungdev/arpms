import type { ReportBundle } from "@/features/reports/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function ComplianceTemplate({ bundle }: { bundle: ReportBundle }) {
  const { policies, chronologicalEntries, totals, currency, fxRates } = bundle
  const fmt = (minor: number) => formatMoneyFromGbp(minor, currency, fxRates)

  const taxAndInsuranceEntries = chronologicalEntries.filter(
    (item) =>
      item.entry.entryKind === "expense" &&
      (item.behaviorKey === "tax" || item.behaviorKey === "fire_insurance")
  )

  return (
    <div className="space-y-5">
      <div className="a4-avoid-break grid grid-cols-3 gap-2">
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Active Policies Tracked
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold">
            {policies.length}
          </div>
        </div>
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Fire Insurance Paid (Period)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold">
            {fmt(totals.fireInsuranceMinorGbp)}
          </div>
        </div>
        <div className="border border-neutral-300 p-2">
          <div className="text-[9px] uppercase text-neutral-500">
            Tax &amp; Statutory Paid (Period)
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold">
            {fmt(totals.taxExpenseMinorGbp)}
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-1 border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
          1. Fire Insurance &amp; Statutory Permits Register
        </h3>
        <table className="a4-table w-full border-collapse text-[10px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-left text-[9px] uppercase text-neutral-600">
              <th className="px-1.5 py-1.5">Policy No</th>
              <th className="px-1.5 py-1.5">Title &amp; Provider</th>
              <th className="px-1.5 py-1.5">Business &amp; Room</th>
              <th className="px-1.5 py-1.5">Expiry</th>
              <th className="px-1.5 py-1.5 text-right">Premium</th>
              <th className="px-1.5 py-1.5 text-right">Coverage</th>
              <th className="px-1.5 py-1.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {policies.map(
              ({
                policy,
                businessCode,
                locationLabel,
                daysRemaining,
                status,
              }) => (
                <tr key={policy.id} className="border-b border-neutral-200">
                  <td className="px-1.5 py-1.5 font-mono font-semibold">
                    {policy.policyNumber}
                  </td>
                  <td className="px-1.5 py-1.5">
                    <div className="font-medium">{policy.title}</div>
                    <div className="text-[9px] text-neutral-500">
                      {policy.providerName}
                    </div>
                  </td>
                  <td className="px-1.5 py-1.5 text-[9.5px]">
                    <span className="font-mono font-semibold">
                      {businessCode}
                    </span>{" "}
                    · {locationLabel}
                  </td>
                  <td className="px-1.5 py-1.5 font-mono whitespace-nowrap">
                    {formatDisplayDate(policy.expiryDate)}
                  </td>
                  <td className="px-1.5 py-1.5 text-right font-mono tabular-nums">
                    {fmt(policy.premiumMinorGbp)}
                  </td>
                  <td className="px-1.5 py-1.5 text-right font-mono tabular-nums">
                    {fmt(policy.coverageMinorGbp)}
                  </td>
                  <td className="px-1.5 py-1.5 font-mono uppercase">
                    {status === "expired"
                      ? "EXPIRED"
                      : status === "expiring_soon"
                        ? `DUE (${daysRemaining}d)`
                        : "ACTIVE"}
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>

      <div>
        <h3 className="mb-1 border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
          2. Tax &amp; Insurance Payments Logged in Period
        </h3>
        <table className="a4-table w-full border-collapse text-[10px]">
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 text-left text-[9px] uppercase text-neutral-600">
              <th className="px-1.5 py-1">Date</th>
              <th className="px-1.5 py-1">Business</th>
              <th className="px-1.5 py-1">Category</th>
              <th className="px-1.5 py-1">Description / Ref</th>
              <th className="px-1.5 py-1 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {taxAndInsuranceEntries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2 py-3 text-neutral-500">
                  No tax or fire insurance payments recorded inside this period.
                </td>
              </tr>
            ) : (
              taxAndInsuranceEntries.map(
                ({ entry, businessCode, categoryName }) => (
                  <tr key={entry.id} className="border-b border-neutral-200">
                    <td className="px-1.5 py-1 font-mono whitespace-nowrap">
                      {formatDisplayDate(entry.entryDate)}
                    </td>
                    <td className="px-1.5 py-1 font-mono">{businessCode}</td>
                    <td className="px-1.5 py-1">{categoryName}</td>
                    <td className="px-1.5 py-1">
                      {entry.title}
                      {entry.metadata.referenceNo
                        ? ` (${entry.metadata.referenceNo})`
                        : ""}
                    </td>
                    <td className="px-1.5 py-1 text-right font-mono tabular-nums">
                      {fmt(entry.amountMinorGbp)}
                    </td>
                  </tr>
                )
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
