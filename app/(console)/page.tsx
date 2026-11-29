import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  FileSpreadsheet,
  ShieldAlert,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AutomationPanel } from "@/features/arpms/components/automation-panel"
import { KpiStrip } from "@/features/arpms/components/kpi-strip"
import { PortfolioCharts } from "@/features/arpms/components/portfolio-charts"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
  buildPortfolioOverview,
} from "@/features/arpms/services"
import { getPortfolioDataset } from "@/features/arpms/repositories"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function ArpmsOverviewPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveArpmsContext(sp)

  const [dataset, model] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    buildPortfolioOverview({
      taxYear: ctx.taxYear,
      scope: ctx.scope,
      currency: ctx.currency,
      fxRates: ctx.fxRates,
    }),
  ])

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {model.scope.scopeLabel}
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {model.taxYear.label}
            </Badge>
            <Badge variant="secondary" className="font-mono text-[11px]">
              {model.currency}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {model.scope.scopeSubtitle} · UK Tax Year W.COMM{" "}
            {formatDisplayDate(model.taxYear.startDate)} →{" "}
            {formatDisplayDate(model.taxYear.endDate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template: "monthly",
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            Monthly Report
          </Button>
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template: "year_end",
                })}
              />
            }
          >
            Year-End Summary
          </Button>
        </div>
      </div>

      {/* Automation Bar */}
      <AutomationPanel
        taxYear={model.taxYear}
        taxYears={model.taxYears}
        automationRule={model.automationRule}
        maxWeeksGenerated={model.totals.maxWeeksGenerated}
        unitsBehindWeek52={model.totals.unitsBehindWeek52}
      />

      {/* Compliance & Notice Alert Strip */}
      {model.complianceAlerts.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>{model.complianceAlerts.length} compliance alert(s):</strong>{" "}
              {model.complianceAlerts
                .slice(0, 2)
                .map(
                  (a) =>
                    `${a.unit?.displayName ?? a.property.name} — ${a.record.title}`
                )
                .join(" · ")}
            </span>
          </div>
          <Link
            href={buildConsoleHref("/compliance", currentQuery)}
            className="font-medium text-amber-700 underline-offset-4 hover:underline dark:text-amber-300"
          >
            Review Compliance →
          </Link>
        </div>
      ) : null}

      {/* KPI Strip */}
      <KpiStrip model={model} />

      {/* SVG Charts & Cashflow Breakdown */}
      <PortfolioCharts model={model} />

      {/* Property Rollups */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
          <div>
            <CardTitle className="text-sm">Property Portfolio Rollup</CardTitle>
            <CardDescription className="text-xs">
              Click any property to filter dashboard scope or jump into unit 52-week
              ledgers
            </CardDescription>
          </div>
          <Button
            size="xs"
            variant="outline"
            render={<Link href={buildConsoleHref("/properties", currentQuery)} />}
          >
            Master Directory
            <ArrowRight className="size-3" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property</TableHead>
                <TableHead className="text-center">Occupancy</TableHead>
                <TableHead className="text-right">Occupied Expected</TableHead>
                <TableHead className="text-right">Void Loss</TableHead>
                <TableHead className="text-right">Collected</TableHead>
                <TableHead className="text-right">Active Arrears</TableHead>
                <TableHead className="text-right">Collection %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {model.propertyRollups.map((prop) => (
                <TableRow key={prop.property.id}>
                  <TableCell>
                    <Link
                      href={buildConsoleHref("/", currentQuery, {
                        scope: `property:${prop.property.id}`,
                      })}
                      className="font-medium hover:underline"
                    >
                      {prop.property.name}
                    </Link>
                    <div className="text-[11px] text-muted-foreground">
                      {prop.units.map((u) => u.unit.unitLabel).join(", ")}
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs">
                    <Badge
                      variant={
                        prop.vacantCount > 0 ? "secondary" : "outline"
                      }
                      className="font-mono text-[10px]"
                    >
                      {prop.occupiedCount}/{prop.unitCount}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatMoneyFromGbp(
                      prop.occupiedExpectedMinorGbp,
                      model.currency,
                      model.fxRates
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                    {prop.voidLossMinorGbp > 0
                      ? formatMoneyFromGbp(
                          prop.voidLossMinorGbp,
                          model.currency,
                          model.fxRates
                        )
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatMoneyFromGbp(
                      prop.collectedMinorGbp,
                      model.currency,
                      model.fxRates
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-rose-600 tabular-nums dark:text-rose-400">
                    {prop.activeArrearsMinorGbp > 0
                      ? `-${formatMoneyFromGbp(
                          prop.activeArrearsMinorGbp,
                          model.currency,
                          model.fxRates
                        )}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium tabular-nums">
                    {prop.collectionRatePct}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Bottom Split: Arrears Watchlist + Recent Rent Payments */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-sm">
              <AlertTriangle className="size-4 text-rose-600" />
              Active Tenancy Arrears Watchlist
            </CardTitle>
            <CardDescription className="text-xs">
              Calculated per tenancy (excluding vacant void weeks)
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit &amp; Tenant</TableHead>
                  <TableHead className="text-right">Weekly</TableHead>
                  <TableHead className="text-right">Arrears</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {model.arrearsWatchlist.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-6 text-center text-xs text-muted-foreground"
                    >
                      No active tenancies in arrears in this scope.
                    </TableCell>
                  </TableRow>
                ) : (
                  model.arrearsWatchlist.slice(0, 8).map((snap) => (
                    <TableRow key={snap.unit.id}>
                      <TableCell>
                        <Link
                          href={buildConsoleHref(
                            `/units/${snap.unit.id}`,
                            currentQuery
                          )}
                          className="font-medium hover:underline"
                        >
                          {snap.unit.displayName}
                        </Link>
                        <div className="text-[11px] text-muted-foreground">
                          {snap.currentTenantDisplay}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatMoneyFromGbp(
                          snap.unit.weeklyRentMinorGbp,
                          model.currency,
                          model.fxRates
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                        -
                        {formatMoneyFromGbp(
                          snap.activeArrearsMinorGbp,
                          model.currency,
                          model.fxRates
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <RecordPaymentDialog
                          taxYearId={model.taxYear.id}
                          units={dataset.units}
                          tenancies={dataset.tenancies}
                          activeCurrency={model.currency}
                          fxRates={model.fxRates}
                          defaultUnitId={snap.unit.id}
                          trigger={
                            <Button size="xs" variant="outline">
                              Pay
                            </Button>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between border-b">
            <div>
              <CardTitle className="text-sm">Latest Rent Payments</CardTitle>
              <CardDescription className="text-xs">
                Most recent receipts logged in {model.taxYear.label}
              </CardDescription>
            </div>
            <Button
              size="xs"
              variant="outline"
              render={<Link href={buildConsoleHref("/ledger", currentQuery)} />}
            >
              Open Matrix
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Unit / Tenant</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {model.recentPayments.slice(0, 8).map((item) => (
                  <TableRow key={item.payment.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {formatDisplayDate(item.payment.paymentDate)}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={buildConsoleHref(
                          `/units/${item.unit.id}`,
                          currentQuery
                        )}
                        className="font-medium hover:underline"
                      >
                        {item.unit.displayName}
                      </Link>
                      <div className="text-[11px] text-muted-foreground">
                        {item.tenantDisplay} ·{" "}
                        {item.payment.paymentMethod.replace("_", " ")}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                      +
                      {formatMoneyFromGbp(
                        item.payment.amountMinorGbp,
                        model.currency,
                        model.fxRates
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
