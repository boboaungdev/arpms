import { ArrowDownLeft, ArrowUpRight, Percent, Wallet } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import type { PortfolioOverviewModel } from "@/features/dashboard/types"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function KpiStrip({
  model,
}: {
  model: PortfolioOverviewModel
}) {
  const { totals, currency, fxRates, dateRange } = model

  const items = [
    {
      label: "Total Income (+)",
      value: formatMoneyFromGbp(totals.incomeMinorGbp, currency, fxRates),
      sub: `${totals.activeBusinessCount} active units · ${dateRange.totalDays} days`,
      icon: ArrowUpRight,
      tone: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Total Expenses (-)",
      value: formatMoneyFromGbp(totals.expenseMinorGbp, currency, fxRates),
      sub: `Includes ${formatMoneyFromGbp(
        totals.taxExpenseMinorGbp,
        currency,
        fxRates
      )} tax & statutory`,
      icon: ArrowDownLeft,
      tone: "text-rose-600 dark:text-rose-400",
    },
    {
      label: "Operating Profit (Pre-Tax)",
      value: formatMoneyFromGbp(
        totals.operatingProfitMinorGbp,
        currency,
        fxRates
      ),
      sub: `Before tax · ${totals.entryCount} ledger items`,
      icon: Wallet,
      tone:
        totals.operatingProfitMinorGbp >= 0
          ? "text-foreground"
          : "text-destructive",
    },
    {
      label: "Net Profit (After All Costs)",
      value: formatMoneyFromGbp(totals.netProfitMinorGbp, currency, fxRates),
      sub: `Net Margin ${totals.netMarginPct}% · ${totals.noteCount} notes`,
      icon: Percent,
      tone:
        totals.netProfitMinorGbp >= 0
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-destructive",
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
              <div className="text-[11px] text-muted-foreground">{item.sub}</div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
