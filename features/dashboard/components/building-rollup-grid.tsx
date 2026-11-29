import Link from "next/link"
import { Building2, MapPin } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import type { BuildingRollup } from "@/features/dashboard/types"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"

export function BuildingRollupGrid({
  rollups,
  currency,
  fxRates,
  currentQuery,
}: {
  rollups: BuildingRollup[]
  currency: CurrencyCode
  fxRates: FxRates
  currentQuery: Record<string, string | undefined>
}) {
  if (rollups.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Premises &amp; Building Clusters (Address → Building → Room)
          </h2>
        </div>
        <Link
          href={buildConsoleHref("/locations", currentQuery)}
          className="text-xs font-medium text-primary hover:underline"
        >
          Manage Addresses &amp; Rooms →
        </Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {rollups.map((rollup) => (
          <Card key={rollup.building.id} size="sm">
            <CardHeader className="border-b pb-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Building2 className="size-3.5 text-primary" />
                  <span>
                    {rollup.building.code} · {rollup.building.name}
                  </span>
                </div>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {rollup.businesses.length} units
                </Badge>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <MapPin className="size-3" />
                {rollup.address.label} ({rollup.address.street})
              </div>
            </CardHeader>

            <CardContent className="space-y-2 pt-2">
              {rollup.businesses.map((perf) => (
                <div
                  key={perf.business.id}
                  className="flex items-center justify-between border border-border bg-muted/20 px-2.5 py-1.5 text-xs"
                >
                  <div className="min-w-0">
                    <Link
                      href={buildConsoleHref(
                        `/businesses/${perf.business.id}`,
                        currentQuery
                      )}
                      className="block truncate font-medium hover:underline"
                    >
                      {perf.location.room.roomNumber}: {perf.business.name}
                    </Link>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {perf.business.code} · Rent{" "}
                      {formatMoneyFromGbp(
                        perf.location.room.monthlyRentMinorGbp,
                        currency,
                        fxRates
                      )}
                      /mo
                    </span>
                  </div>
                  <div className="ml-2 shrink-0 text-right font-mono text-[11px] tabular-nums">
                    <div
                      className={
                        perf.netProfitMinorGbp >= 0
                          ? "font-semibold text-emerald-600 dark:text-emerald-400"
                          : "font-semibold text-rose-600 dark:text-rose-400"
                      }
                    >
                      {formatMoneyFromGbp(
                        perf.netProfitMinorGbp,
                        currency,
                        fxRates
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      net profit
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between border-t pt-2 text-xs">
                <span className="text-muted-foreground">Building Net</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatMoneyFromGbp(
                    rollup.netProfitMinorGbp,
                    currency,
                    fxRates
                  )}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
