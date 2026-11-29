import Link from "next/link"
import {
  AlertTriangle,
  Building2,
  Calendar,
  FileSpreadsheet,
  ShieldCheck,
  Users,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { BusinessPerformance } from "@/features/businesses/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"

export function BusinessServiceCard({
  perf,
  currency,
  fxRates,
  currentQuery,
}: {
  perf: BusinessPerformance
  currency: CurrencyCode
  fxRates: FxRates
  currentQuery: Record<string, string | undefined>
}) {
  const { business, location } = perf
  const ratio =
    perf.incomeMinorGbp > 0
      ? Math.min(100, Math.round((perf.expenseMinorGbp / perf.incomeMinorGbp) * 100))
      : perf.expenseMinorGbp > 0
        ? 100
        : 0

  const detailHref = buildConsoleHref(`/businesses/${business.id}`, currentQuery)
  const printHref = buildConsoleHref("/reports", currentQuery, {
    scope: `business:${business.id}`,
    template: "pnl",
  })

  return (
    <Card size="sm" className="flex flex-col justify-between">
      <CardHeader className="border-b pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                {business.code}
              </span>
              <Badge
                variant={
                  business.status === "active"
                    ? "secondary"
                    : business.status === "pre_launch"
                      ? "outline"
                      : "destructive"
                }
                className="h-4 px-1.5 text-[10px] uppercase"
              >
                {business.status.replace("_", " ")}
              </Badge>
            </div>
            <CardTitle className="mt-1.5 truncate text-sm">
              <Link href={detailHref} className="hover:underline">
                {business.name}
              </Link>
            </CardTitle>
          </div>
          {perf.expiredPoliciesCount > 0 || perf.expiringPoliciesCount > 0 ? (
            <Badge
              variant="destructive"
              className="shrink-0 gap-1 text-[10px]"
              title="Fire insurance or permit needs attention"
            >
              <AlertTriangle className="size-3" />
              Policy
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="shrink-0 gap-1 text-[10px] text-emerald-700 dark:text-emerald-400"
            >
              <ShieldCheck className="size-3" />
              Insured
            </Badge>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Building2 className="size-3" />
            {location.address.label} · {location.building.code} · {location.room.roomNumber}
          </span>
          <span className="inline-flex items-center gap-1 font-mono">
            <Calendar className="size-3" />
            Opened {formatDisplayDate(business.openDate)}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-1">
        <div className="grid grid-cols-3 gap-2 border border-border bg-muted/25 p-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              + Income
            </div>
            <div className="font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(perf.incomeMinorGbp, currency, fxRates)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              - Expense
            </div>
            <div className="font-mono text-xs font-semibold text-rose-600 tabular-nums dark:text-rose-400">
              {formatMoneyFromGbp(perf.expenseMinorGbp, currency, fxRates)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Net Profit
            </div>
            <div
              className={`font-mono text-xs font-semibold tabular-nums ${
                perf.netProfitMinorGbp >= 0
                  ? "text-foreground"
                  : "text-destructive"
              }`}
            >
              {formatMoneyFromGbp(perf.netProfitMinorGbp, currency, fxRates)}
            </div>
          </div>
        </div>

        {/* Expense-to-Income Burn Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">
              Expense Ratio ({ratio}%) · Net Margin {perf.netMarginPct}%
            </span>
            <span className="font-mono text-muted-foreground">
              {perf.entryCount} entries
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden bg-muted">
            <div
              className={`h-full ${
                ratio > 85 ? "bg-rose-500" : "bg-emerald-500"
              }`}
              style={{ width: `${ratio}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3" />
            {perf.staffCount} staff · Mgr: {business.managerName}
          </span>
          <span className="font-mono">
            Rent{" "}
            {formatMoneyFromGbp(
              location.room.monthlyRentMinorGbp,
              currency,
              fxRates
            )}
            /mo
          </span>
        </div>
      </CardContent>

      <CardFooter className="justify-between gap-2 bg-muted/20 py-2">
        <Button size="xs" variant="ghost" render={<Link href={detailHref} />}>
          Open Console
        </Button>
        <Button size="xs" variant="outline" render={<Link href={printHref} />}>
          <FileSpreadsheet className="size-3" />
          A4 P&amp;L
        </Button>
      </CardFooter>
    </Card>
  )
}
