import type { ReportBundle } from "@/features/reports/types"
import { formatDisplayDate } from "@/lib/format/date"
import { CURRENCY_META } from "@/lib/format/money"

export function A4SheetFrame({
  bundle,
  children,
}: {
  bundle: ReportBundle
  children: React.ReactNode
}) {
  const { scope, dateRange, currency, fxRates, templateMeta, reportCode } =
    bundle
  const singleBusiness =
    bundle.businesses.length === 1 ? bundle.businesses[0] : null
  const currencyMeta = CURRENCY_META[currency]

  return (
    <article className="a4-sheet flex flex-col justify-between text-[11px] leading-snug text-neutral-900">
      <div>
        {/* Formal Report Letterhead */}
        <header className="border-b-2 border-neutral-900 pb-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-neutral-500">
                Multi-Unit Business Management Console · Official A4 Statement
              </div>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight text-neutral-950">
                {templateMeta.title}
              </h2>
              <p className="mt-0.5 text-[11px] text-neutral-600">
                {scope.scopeLabel} — {scope.scopeSubtitle}
              </p>
            </div>

            <div className="shrink-0 border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-right font-mono text-[10px]">
              <div className="font-bold text-neutral-900">{reportCode}</div>
              <div className="text-neutral-600">
                Currency: {currency} ({currencyMeta.symbol})
              </div>
              <div className="text-neutral-600">
                Units: {bundle.businesses.length}
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-neutral-200 pt-2 text-[10px]">
            <div>
              <span className="font-semibold uppercase text-neutral-500">
                Reporting Duration:
              </span>{" "}
              <span className="font-mono font-semibold text-neutral-900">
                {formatDisplayDate(dateRange.from)} –{" "}
                {formatDisplayDate(dateRange.to)}
              </span>{" "}
              <span className="text-neutral-500">({dateRange.totalDays}d)</span>
            </div>

            <div>
              {singleBusiness ? (
                <>
                  <span className="font-semibold uppercase text-neutral-500">
                    Business Open Date:
                  </span>{" "}
                  <span className="font-mono font-semibold text-neutral-900">
                    {formatDisplayDate(singleBusiness.business.openDate)}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-semibold uppercase text-neutral-500">
                    Scope Mode:
                  </span>{" "}
                  <span className="font-semibold text-neutral-900">
                    {scope.scopeType.toUpperCase()}
                  </span>
                </>
              )}
            </div>

            <div className="text-right">
              <span className="font-semibold uppercase text-neutral-500">
                FX Reference:
              </span>{" "}
              <span className="font-mono text-neutral-900">
                {currency === "GBP"
                  ? "Base GBP (1.0000)"
                  : `1 GBP = ${fxRates[currency]} ${currency}`}
              </span>
            </div>
          </div>
        </header>

        {/* Main Report Content */}
        <div className="mt-4 space-y-4">{children}</div>
      </div>

      {/* Audit & Signature Footer */}
      <footer className="a4-avoid-break mt-8 border-t border-neutral-300 pt-4">
        <div className="grid grid-cols-2 gap-8">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-neutral-500">
              Prepared By
            </div>
            <div className="mt-5 border-b border-neutral-400 pb-1 font-medium text-neutral-900">
              {bundle.preparedBy}
            </div>
            <div className="mt-1 text-[9px] text-neutral-500">
              Signature &amp; Date
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-neutral-500">
              Approved By
            </div>
            <div className="mt-5 border-b border-neutral-400 pb-1 font-medium text-neutral-900">
              {bundle.approvedBy}
            </div>
            <div className="mt-1 text-[9px] text-neutral-500">
              Signature &amp; Date
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-neutral-200 pt-2 font-mono text-[9px] text-neutral-500">
          <span>
            Generated {bundle.generatedAtIso.slice(0, 16).replace("T", " ")} UTC
          </span>
          <span>
            Accounting Base: GBP (£) · Displayed in {currency} ({currencyMeta.symbol})
          </span>
        </div>
      </footer>
    </article>
  )
}
