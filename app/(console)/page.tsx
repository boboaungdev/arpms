import Link from "next/link"
import { AlertTriangle, FileSpreadsheet } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { BusinessFormDialog } from "@/features/businesses/components/business-crud-dialog"
import { BusinessServiceCard } from "@/features/businesses/components/business-service-card"
import { listCategories } from "@/features/categories/repository"
import { listStaffMembers } from "@/features/compliance/repository"
import { BuildingRollupGrid } from "@/features/dashboard/components/building-rollup-grid"
import { KpiStrip } from "@/features/dashboard/components/kpi-strip"
import { RevenueCostSvgChart } from "@/features/dashboard/components/revenue-cost-svg-chart"
import {
  pickParam,
  resolveConsoleContext,
  type ConsolePageSearchParams,
} from "@/features/dashboard/query"
import { buildPortfolioOverview } from "@/features/dashboard/service"
import { LedgerTable } from "@/features/ledger/components/ledger-table"
import { listRooms } from "@/features/locations/repository"
import { listRoomsWithHierarchy } from "@/features/locations/service"
import { formatDisplayDate } from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export default async function ConsoleOverviewPage({
  searchParams,
}: {
  searchParams: Promise<ConsolePageSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveConsoleContext(sp)

  const [model, roomsWithHierarchy, categories, rooms, staffMembers] =
    await Promise.all([
      buildPortfolioOverview(ctx),
      listRoomsWithHierarchy(),
      listCategories(),
      listRooms(),
      listStaffMembers(),
    ])

  const currentQuery: Record<string, string | undefined> = {
    scope: pickParam(sp.scope),
    preset: pickParam(sp.preset),
    from: pickParam(sp.from),
    to: pickParam(sp.to),
  }

  return (
    <div className="space-y-6">
      {/* Scope & Period Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {model.scope.scopeLabel}
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {model.dateRange.label}
            </Badge>
            <Badge variant="secondary" className="font-mono text-[11px]">
              {model.currency}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {model.scope.scopeSubtitle} · Period {formatDisplayDate(model.dateRange.from)}{" "}
            to {formatDisplayDate(model.dateRange.to)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BusinessFormDialog roomsWithHierarchy={roomsWithHierarchy} />
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template:
                    model.businesses.length === 1 ? "pnl" : "consolidated",
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            Generate A4 Report
          </Button>
        </div>
      </div>

      {/* Compliance Alert Banner when Fire Insurance / Permits expire soon */}
      {model.complianceAlerts.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Compliance Notice:</strong>{" "}
              {model.complianceAlerts
                .map(
                  (a) =>
                    `${a.businessCode} (${a.policy.policyNumber} — ${
                      a.daysRemaining < 0
                        ? `expired ${Math.abs(a.daysRemaining)}d ago`
                        : `renews in ${a.daysRemaining}d`
                    })`
                )
                .join(" · ")}
            </span>
          </div>
          <Link
            href={buildConsoleHref("/compliance", currentQuery)}
            className="font-medium underline underline-offset-2"
          >
            Review Fire Insurance &amp; Permits →
          </Link>
        </div>
      ) : null}

      {/* Top 4 Financial KPIs */}
      <KpiStrip model={model} />

      {/* Server-Rendered Vector SVG Comparison & Unified Expense Breakdown */}
      <RevenueCostSvgChart
        businesses={model.businesses}
        expenseDistribution={model.expenseDistribution}
        currency={model.currency}
        fxRates={model.fxRates}
      />

      {/* Business Microservices Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Business Microservice Units ({model.businesses.length})
          </h2>
          <span className="text-[11px] text-muted-foreground">
            Click any business card to inspect P&amp;L, staff, notes, or edit/remove
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {model.businesses.map((perf) => (
            <BusinessServiceCard
              key={perf.business.id}
              perf={perf}
              currency={model.currency}
              fxRates={model.fxRates}
              currentQuery={currentQuery}
            />
          ))}
        </div>
      </div>

      {/* Address -> Building -> Room Rollups */}
      <BuildingRollupGrid
        rollups={model.buildingRollups}
        currency={model.currency}
        fxRates={model.fxRates}
        currentQuery={currentQuery}
      />

      {/* Recent Dated Entries */}
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Dated Entries &amp; Notes</CardTitle>
              <CardDescription>
                Showing latest {model.recentEntries.length} records in selected date
                duration ({formatDisplayDate(model.dateRange.from)} –{" "}
                {formatDisplayDate(model.dateRange.to)})
              </CardDescription>
            </div>
            <Link
              href={buildConsoleHref("/ledger", currentQuery)}
              className="text-xs font-medium text-primary hover:underline"
            >
              Open Full Ledger →
            </Link>
          </div>
        </CardHeader>
        <CardContent className="px-0 pt-0">
          <LedgerTable
            items={model.recentEntries}
            businesses={model.businesses.map((b) => b.business)}
            rooms={rooms}
            categories={categories}
            staffMembers={staffMembers}
            currency={model.currency}
            fxRates={model.fxRates}
          />
        </CardContent>
      </Card>
    </div>
  )
}
