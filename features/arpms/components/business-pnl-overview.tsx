import {
  ArrowDownRight,
  ArrowUpRight,
  Landmark,
  Wallet,
} from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { BusinessPnlSummary } from "@/features/arpms/types/portfolio"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function BusinessPnlKpiStrip({ pnl }: { pnl: BusinessPnlSummary }) {
  const { totals, taxRateBps } = pnl
  const taxRateLabel =
    totals.loggedTaxMinorGbp > 0
      ? "Actual logged tax entries"
      : taxRateBps > 0
        ? `Estimated reserve (${(taxRateBps / 100).toFixed(1)}%)`
        : "No tax logged in period"

  const items = [
    {
      label: "Gross Income",
      value: formatMoneyFromGbp(totals.grossIncomeMinorGbp),
      sub: `Rent ${formatMoneyFromGbp(totals.rentIncomeMinorGbp)} · Other ${formatMoneyFromGbp(totals.otherIncomeMinorGbp)}`,
      icon: ArrowUpRight,
      tone: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Total Expenses",
      value: formatMoneyFromGbp(totals.expenseMinorGbp),
      sub: "Repairs, utilities, insurance, fees",
      icon: ArrowDownRight,
      tone:
        totals.expenseMinorGbp > 0
          ? "text-rose-600 dark:text-rose-400"
          : "text-foreground",
    },
    {
      label: "Tax",
      value: formatMoneyFromGbp(totals.effectiveTaxMinorGbp),
      sub: taxRateLabel,
      icon: Landmark,
      tone:
        totals.effectiveTaxMinorGbp > 0
          ? "text-amber-600 dark:text-amber-400"
          : "text-foreground",
    },
    {
      label: "Net Profit",
      value: formatMoneyFromGbp(totals.netProfitMinorGbp, { signed: true }),
      sub: `Net margin ${totals.netMarginPct}% · Pre-tax ${formatMoneyFromGbp(totals.netBeforeTaxMinorGbp)}`,
      icon: Wallet,
      tone:
        totals.netProfitMinorGbp >= 0
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-rose-600 dark:text-rose-400",
    },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <Card key={item.label} size="sm">
            <CardContent className="space-y-1.5 py-1">
              <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <span>{item.label}</span>
                <Icon className={`size-3.5 ${item.tone}`} />
              </div>
              <div
                className={`font-mono text-xl font-semibold tracking-tight tabular-nums ${item.tone}`}
              >
                {item.value}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                {item.sub}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

export function MonthlyPnlCharts({
  pnl,
  printMode = false,
}: {
  pnl: BusinessPnlSummary
  printMode?: boolean
}) {
  const maxBar = Math.max(
    1,
    ...pnl.monthlySeries.flatMap((m) => [
      m.incomeMinorGbp,
      m.expenseMinorGbp + m.taxMinorGbp,
    ])
  )

  const expenseAndTaxCats = pnl.categoryBreakdown.filter(
    (c) => c.kind === "expense" || c.kind === "tax"
  )
  const maxCat = Math.max(1, ...expenseAndTaxCats.map((c) => c.totalMinorGbp))

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card
        className={`lg:col-span-8 ${
          printMode ? "border-neutral-300 bg-white text-neutral-900" : ""
        }`}
      >
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
          <div>
            <CardTitle className="text-xs font-semibold uppercase tracking-wider">
              Monthly Income vs Expenses &amp; Tax
            </CardTitle>
            <CardDescription className="text-[11px]">
              Month-by-month business cashflow &amp; net performance
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-emerald-600" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-rose-500" />
              Expenses
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-amber-500" />
              Tax
            </span>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
            {pnl.monthlySeries.map((pt) => {
              const incH = Math.round((pt.incomeMinorGbp / maxBar) * 100)
              const expH = Math.round((pt.expenseMinorGbp / maxBar) * 100)
              const taxH = Math.round((pt.taxMinorGbp / maxBar) * 100)
              const isSelected = pt.yearMonth === pnl.period.yearMonth

              return (
                <div
                  key={pt.yearMonth}
                  title={`${pt.label}\nIncome: ${formatMoneyFromGbp(pt.incomeMinorGbp)}\nExpenses: ${formatMoneyFromGbp(pt.expenseMinorGbp)}\nTax: ${formatMoneyFromGbp(pt.taxMinorGbp)}\nNet: ${formatMoneyFromGbp(pt.netProfitMinorGbp, { signed: true })}`}
                  className={`flex flex-col items-center gap-1.5 p-1 ${
                    isSelected && !printMode
                      ? "bg-muted/70 ring-1 ring-border"
                      : ""
                  }`}
                >
                  <div className="flex h-36 w-full items-end justify-center gap-0.5">
                    <div
                      className="w-2.5 bg-emerald-600 transition-all"
                      style={{
                        height: `${pt.incomeMinorGbp > 0 ? Math.max(4, incH) : 2}%`,
                        opacity: pt.incomeMinorGbp > 0 ? 1 : 0.15,
                      }}
                    />
                    <div className="flex h-full w-2.5 flex-col justify-end">
                      {pt.taxMinorGbp > 0 ? (
                        <div
                          className="w-full bg-amber-500"
                          style={{ height: `${Math.max(4, taxH)}%` }}
                        />
                      ) : null}
                      <div
                        className="w-full bg-rose-500"
                        style={{
                          height: `${pt.expenseMinorGbp > 0 ? Math.max(4, expH) : 2}%`,
                          opacity: pt.expenseMinorGbp > 0 ? 1 : 0.15,
                        }}
                      />
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {pt.shortLabel.split(" ")[0]}
                  </span>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Card
        className={`lg:col-span-4 ${
          printMode ? "border-neutral-300 bg-white text-neutral-900" : ""
        }`}
      >
        <CardHeader className="border-b">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider">
            Expense &amp; Tax Breakdown
          </CardTitle>
          <CardDescription className="text-[11px]">
            {pnl.period.label}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          {expenseAndTaxCats.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              No expenses or tax entries logged in this period yet.
            </p>
          ) : (
            expenseAndTaxCats.slice(0, 7).map((cat) => {
              const pct = Math.round((cat.totalMinorGbp / maxCat) * 100)
              return (
                <div key={`${cat.kind}:${cat.category}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium">
                      {cat.label}{" "}
                      <span className="font-mono text-[10px] text-muted-foreground">
                        ({cat.count})
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums">
                      {formatMoneyFromGbp(cat.totalMinorGbp)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-muted">
                    <div
                      className={
                        cat.kind === "tax" ? "h-full bg-amber-500" : "h-full bg-rose-500"
                      }
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
