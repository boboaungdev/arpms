import type { BusinessPerformance, ExpenseCategorySubtotal } from "@/features/businesses/types"
import { formatMoneyFromGbp } from "@/lib/format/money"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"

export function RevenueCostSvgChart({
  businesses,
  expenseDistribution,
  currency,
  fxRates,
  printMode = false,
}: {
  businesses: BusinessPerformance[]
  expenseDistribution: ExpenseCategorySubtotal[]
  currency: CurrencyCode
  fxRates: FxRates
  printMode?: boolean
}) {
  const maxVal = Math.max(
    1,
    ...businesses.flatMap((b) => [b.incomeMinorGbp, b.expenseMinorGbp])
  )

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Left: Pure Server-Component SVG Bar Comparison */}
      <div
        className={`border p-4 lg:col-span-7 ${
          printMode ? "border-neutral-300 bg-white text-neutral-900" : "border-border bg-card"
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider">
              Income (+) vs Expense (-) by Business
            </h3>
            <p
              className={`text-[11px] ${
                printMode ? "text-neutral-500" : "text-muted-foreground"
              }`}
            >
              Side-by-side cashflow comparison across selected units
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-emerald-600" />
              Income (+)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-rose-600" />
              Expense (-)
            </span>
          </div>
        </div>

        {businesses.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No business data in current scope.
          </p>
        ) : (
          <div className="space-y-3">
            {businesses.map((perf) => {
              const incPct = Math.round((perf.incomeMinorGbp / maxVal) * 100)
              const expPct = Math.round((perf.expenseMinorGbp / maxVal) * 100)
              return (
                <div key={perf.business.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium">
                      <span className="font-mono text-[11px] opacity-70">
                        {perf.business.code}
                      </span>{" "}
                      {perf.business.name}
                    </span>
                    <span className="ml-2 shrink-0 font-mono text-[11px] tabular-nums">
                      Net{" "}
                      <strong
                        className={
                          perf.netProfitMinorGbp >= 0
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }
                      >
                        {formatMoneyFromGbp(
                          perf.netProfitMinorGbp,
                          currency,
                          fxRates
                        )}
                      </strong>
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 400 22"
                    className="h-[22px] w-full overflow-visible"
                    role="img"
                    aria-label={`${perf.business.name} income vs expense`}
                  >
                    <rect
                      x="0"
                      y="1"
                      width="400"
                      height="8"
                      fill={printMode ? "#f3f4f6" : "currentColor"}
                      fillOpacity={printMode ? 1 : 0.08}
                    />
                    <rect
                      x="0"
                      y="1"
                      width={Math.max(2, (incPct / 100) * 400)}
                      height="8"
                      fill="#059669"
                    />
                    <rect
                      x="0"
                      y="12"
                      width="400"
                      height="8"
                      fill={printMode ? "#f3f4f6" : "currentColor"}
                      fillOpacity={printMode ? 1 : 0.08}
                    />
                    <rect
                      x="0"
                      y="12"
                      width={Math.max(2, (expPct / 100) * 400)}
                      height="8"
                      fill="#e11d48"
                    />
                  </svg>

                  <div
                    className={`flex justify-between font-mono text-[10px] tabular-nums ${
                      printMode ? "text-neutral-600" : "text-muted-foreground"
                    }`}
                  >
                    <span>
                      + {formatMoneyFromGbp(perf.incomeMinorGbp, currency, fxRates)}
                    </span>
                    <span>
                      - {formatMoneyFromGbp(perf.expenseMinorGbp, currency, fxRates)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Right: Unified Expense (-) Composition Breakdown */}
      <div
        className={`border p-4 lg:col-span-5 ${
          printMode ? "border-neutral-300 bg-white text-neutral-900" : "border-border bg-card"
        }`}
      >
        <div className="mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider">
            Expense (-) Category Breakdown
          </h3>
          <p
            className={`text-[11px] ${
              printMode ? "text-neutral-500" : "text-muted-foreground"
            }`}
          >
            All outflow categories (Salary, Rent, Fire Insurance, Tax, Supplies)
          </p>
        </div>

        {expenseDistribution.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No expenses logged in this date range.
          </p>
        ) : (
          <div className="space-y-2.5">
            {expenseDistribution.slice(0, 8).map((item) => (
              <div key={item.categoryId} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium">
                    {item.categoryName}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums">
                    {formatMoneyFromGbp(item.totalMinorGbp, currency, fxRates)}{" "}
                    <span
                      className={
                        printMode ? "text-neutral-500" : "text-muted-foreground"
                      }
                    >
                      ({item.shareOfExpensePct}%)
                    </span>
                  </span>
                </div>
                <div
                  className={`h-1.5 w-full ${
                    printMode ? "bg-neutral-200" : "bg-muted"
                  }`}
                >
                  <div
                    className={`h-full ${
                      printMode ? "bg-neutral-800" : "bg-foreground/80"
                    }`}
                    style={{ width: `${Math.max(2, item.shareOfExpensePct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
