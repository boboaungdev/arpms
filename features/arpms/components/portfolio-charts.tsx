import type { PortfolioOverviewModel } from "@/features/arpms/types"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function PortfolioCharts({
  model,
  printMode = false,
}: {
  model: PortfolioOverviewModel
  printMode?: boolean
}) {
  const { propertyRollups, currency, fxRates, totals } = model

  const maxVal = Math.max(
    1,
    ...propertyRollups.flatMap((p) => [
      p.occupiedExpectedMinorGbp + p.voidExpectedMinorGbp,
      p.collectedMinorGbp,
    ])
  )

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Left: Pure Server-Rendered SVG Collection vs Expected by Property */}
      <div
        className={`border p-4 lg:col-span-7 ${
          printMode
            ? "border-neutral-300 bg-white text-neutral-900"
            : "border-border bg-card"
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider">
              Rent Collected vs Scheduled by Property
            </h3>
            <p
              className={`text-[11px] ${
                printMode ? "text-neutral-500" : "text-muted-foreground"
              }`}
            >
              Separates occupied rent earned from vacant void exposure
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-emerald-600" />
              Collected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-sky-600" />
              Occupied Expected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-amber-500" />
              Void Loss
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {propertyRollups.map((prop) => {
            const occPct = Math.round(
              (prop.occupiedExpectedMinorGbp / maxVal) * 100
            )
            const voidPct = Math.round((prop.voidExpectedMinorGbp / maxVal) * 100)
            const collPct = Math.round((prop.collectedMinorGbp / maxVal) * 100)
            return (
              <div key={prop.property.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium">
                    <span className="font-mono text-[11px] opacity-65">
                      {prop.property.code}
                    </span>{" "}
                    {prop.property.name}{" "}
                    <span className="text-[11px] text-muted-foreground">
                      ({prop.occupiedCount}/{prop.unitCount} occ)
                    </span>
                  </span>
                  <span className="ml-2 shrink-0 font-mono text-[11px] tabular-nums">
                    {formatMoneyFromGbp(prop.collectedMinorGbp, currency, fxRates)}{" "}
                    <span className="text-muted-foreground">
                      ({prop.collectionRatePct}%)
                    </span>
                  </span>
                </div>

                <svg
                  viewBox="0 0 400 20"
                  className="h-5 w-full overflow-visible"
                  role="img"
                  aria-label={`${prop.property.name} rent collection vs expected`}
                >
                  {/* Top bar: Occupied + Void stacked benchmark */}
                  <rect
                    x="0"
                    y="1"
                    width="400"
                    height="7"
                    fill={printMode ? "#f3f4f6" : "currentColor"}
                    fillOpacity={printMode ? 1 : 0.08}
                  />
                  <rect
                    x="0"
                    y="1"
                    width={Math.max(0, (occPct / 100) * 400)}
                    height="7"
                    fill="#0284c7"
                  />
                  <rect
                    x={(occPct / 100) * 400}
                    y="1"
                    width={Math.max(0, (voidPct / 100) * 400)}
                    height="7"
                    fill="#f59e0b"
                  />

                  {/* Bottom bar: Collected */}
                  <rect
                    x="0"
                    y="11"
                    width="400"
                    height="7"
                    fill={printMode ? "#f3f4f6" : "currentColor"}
                    fillOpacity={printMode ? 1 : 0.08}
                  />
                  <rect
                    x="0"
                    y="11"
                    width={Math.max(2, (collPct / 100) * 400)}
                    height="7"
                    fill="#059669"
                  />
                </svg>
              </div>
            )
          })}
        </div>
      </div>

      {/* Right: Portfolio Health & Automated Breakdown */}
      <div
        className={`border p-4 lg:col-span-5 ${
          printMode
            ? "border-neutral-300 bg-white text-neutral-900"
            : "border-border bg-card"
        }`}
      >
        <h3 className="text-xs font-semibold uppercase tracking-wider">
          Automated Cashflow &amp; Arrears Breakdown
        </h3>
        <p
          className={`mb-4 text-[11px] ${
            printMode ? "text-neutral-500" : "text-muted-foreground"
          }`}
        >
          {model.taxYear.label} · Clear split between tenant arrears &amp; vacant void loss
        </p>

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <span className="text-muted-foreground">Occupied Rent Billed</span>
            <span className="font-mono font-semibold tabular-nums">
              {formatMoneyFromGbp(
                totals.occupiedExpectedMinorGbp,
                currency,
                fxRates
              )}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <span className="text-muted-foreground">Void / Empty Weeks Missed</span>
            <span className="font-mono font-semibold text-amber-600 tabular-nums dark:text-amber-400">
              {formatMoneyFromGbp(totals.voidExpectedMinorGbp, currency, fxRates)}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <span className="text-muted-foreground">Total Cash Collected</span>
            <span className="font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(totals.collectedMinorGbp, currency, fxRates)}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <span className="text-muted-foreground">
              Active Tenant Arrears (Owed)
            </span>
            <span className="font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
              -{formatMoneyFromGbp(totals.activeArrearsMinorGbp, currency, fxRates)}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <span className="text-muted-foreground">Tenancy Overpayments / Credit</span>
            <span className="font-mono font-semibold text-sky-600 tabular-nums dark:text-sky-400">
              +{formatMoneyFromGbp(totals.activeCreditMinorGbp, currency, fxRates)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              Agency Held Funds / Claims
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {formatMoneyFromGbp(totals.heldClaimsMinorGbp, currency, fxRates)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
