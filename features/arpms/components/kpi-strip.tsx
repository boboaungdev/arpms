import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Wallet,
} from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import type { PortfolioOverviewModel } from "@/features/arpms/types"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function KpiStrip({ model }: { model: PortfolioOverviewModel }) {
  const { totals, currency, fxRates } = model

  const items = [
    {
      label: "Rent Collected",
      value: formatMoneyFromGbp(totals.collectedMinorGbp, currency, fxRates),
      sub: `Scheduled total ${formatMoneyFromGbp(
        totals.totalScheduledMinorGbp,
        currency,
        fxRates
      )} (${totals.collectionRatePct}%)`,
      icon: ArrowUpRight,
      tone: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Active Tenant Arrears",
      value: formatMoneyFromGbp(
        totals.activeArrearsMinorGbp,
        currency,
        fxRates
      ),
      sub: `${model.arrearsWatchlist.length} unit(s) owing · Credits ${formatMoneyFromGbp(
        totals.activeCreditMinorGbp,
        currency,
        fxRates
      )}`,
      icon: AlertTriangle,
      tone:
        totals.activeArrearsMinorGbp > 0
          ? "text-rose-600 dark:text-rose-400"
          : "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Void Loss (Vacant)",
      value: formatMoneyFromGbp(totals.voidLossMinorGbp, currency, fxRates),
      sub: `Separated from tenant debt · ${totals.vacantUnitCount} currently empty`,
      icon: Wallet,
      tone: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Occupancy & Schedule",
      value: `${totals.occupiedUnitCount} / ${totals.unitCount} Units`,
      sub: `${totals.occupancyRatePct}% occupied (${totals.noticeUnitCount} notice) · Max Wk ${totals.maxWeeksGenerated}`,
      icon: Building2,
      tone: "text-foreground",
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
              <div className="text-[11px] text-muted-foreground">
                {item.sub}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
