import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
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
import {
  BusinessPnlKpiStrip,
  MonthlyPnlCharts,
} from "@/features/arpms/components/business-pnl-overview"
import { FinancialEntryDialog } from "@/features/arpms/components/financial-entry-dialog"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { buildBusinessPnlSummary } from "@/features/arpms/services/pnl.service"
import { buildPortfolioOverview } from "@/features/arpms/services/portfolio.service"
import { buildMonthlyReport } from "@/features/arpms/services/reports.service"
import { CATEGORY_LABELS } from "@/features/arpms/types/categories"
import { requireSession } from "@/features/auth/services/session.service"
import {
  canEditPortfolio,
  canPrintReports,
} from "@/features/auth/types/auth.types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function ArpmsOverviewPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const [session, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext(sp),
  ])
  const canEdit = canEditPortfolio(session.user.role)
  const canPrint = canPrintReports(session.user.role)

  const [dataset, model, pnl, monthlyRoll] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    buildPortfolioOverview({
      taxYear: ctx.taxYear,
      scope: ctx.scope,
    }),
    buildBusinessPnlSummary({
      taxYear: ctx.taxYear,
      period: ctx.period,
      scope: ctx.scope,
    }),
    buildMonthlyReport(ctx.taxYear, ctx.month, ctx.scope.unitIds),
  ])

  const unpaidMonthlyUnits = monthlyRoll.rows.filter(
    (r) => !r.isVacantInMonth && r.collectedMinorGbp < r.occupiedExpectedMinorGbp
  )

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    mode: pickParam(sp.mode),
    month: pickParam(sp.month),
    week: pickParam(sp.week),
    year: pickParam(sp.year),
    from: pickParam(sp.from),
    to: pickParam(sp.to),
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {model.scope.scopeLabel}
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {ctx.period.label}
            </Badge>
            <Badge variant="secondary" className="font-mono text-[11px]">
              GBP (£)
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {model.scope.scopeSubtitle} ·{" "}
            {ctx.period.mode === "all"
              ? "All Recorded Dates"
              : `Period ${formatDisplayDate(ctx.period.startDate)} → ${formatDisplayDate(ctx.period.endDate)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <FinancialEntryDialog
              properties={dataset.properties}
              units={dataset.units}
              defaultKind="income"
              triggerLabel="Add Income / Expense / Tax"
            />
          ) : null}
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template: "pnl_statement",
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            {canPrint
              ? "Print A4 Profit & Loss (P&L)"
              : "View Profit & Loss (P&L)"}
          </Button>
        </div>
      </div>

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

      {unpaidMonthlyUnits.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarClock className="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <span>
              <strong>
                Rent Reminder ({monthlyRoll.monthLabel}):{" "}
                {unpaidMonthlyUnits.length} occupied unit(s) still due
              </strong>{" "}
              —{" "}
              {unpaidMonthlyUnits
                .slice(0, 3)
                .map((u) => `${u.unit.displayName} (${u.tenantDisplay})`)
                .join(", ")}
              {unpaidMonthlyUnits.length > 3
                ? ` + ${unpaidMonthlyUnits.length - 3} more`
                : ""}
            </span>
          </div>
          <Link
            href={buildConsoleHref("/ledger", currentQuery, { tab: "monthly" })}
            className="font-medium text-sky-700 underline-offset-4 hover:underline dark:text-sky-300"
          >
            Open Monthly Rent Roll →
          </Link>
        </div>
      ) : null}

      {/* Core Business P&L KPIs: Income, Expenses, Tax, Net Profit */}
      <BusinessPnlKpiStrip pnl={pnl} />

      {/* Compact Operational & Occupancy Strip */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        <div className="flex items-center justify-between border border-border bg-card px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Building2 className="size-3.5" />
            <span>Portfolio Occupancy</span>
          </div>
          <span className="font-mono font-semibold tabular-nums">
            {model.totals.occupiedUnitCount} / {model.totals.unitCount} units (
            {model.totals.occupancyRatePct}%)
          </span>
        </div>

        <div className="flex items-center justify-between border border-border bg-card px-3.5 py-2.5 text-xs">
          <span className="text-muted-foreground">Overdue Rent (Arrears)</span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              model.totals.activeArrearsMinorGbp > 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {model.totals.activeArrearsMinorGbp > 0
              ? `-${formatMoneyFromGbp(model.totals.activeArrearsMinorGbp)}`
              : "£0.00"}
          </span>
        </div>

        <div className="flex items-center justify-between border border-border bg-card px-3.5 py-2.5 text-xs">
          <span className="text-muted-foreground">Vacancy Loss (Void)</span>
          <span className="font-mono font-semibold text-amber-600 tabular-nums dark:text-amber-400">
            {formatMoneyFromGbp(model.totals.voidLossMinorGbp)} ({model.totals.vacantUnitCount} vacant)
          </span>
        </div>
      </div>

      {/* Monthly P&L Chart + Expense & Tax Category Breakdown */}
      <MonthlyPnlCharts pnl={pnl} />

      {/* Property Business P&L Rollup */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
          <div>
            <CardTitle className="text-sm">
              Property Profit &amp; Loss (P&amp;L) Rollup ({ctx.period.shortLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Income, expenses, tax, and net profit by property — click any
              property to filter dashboard scope
            </CardDescription>
          </div>
          <Button
            size="xs"
            variant="outline"
            nativeButton={false}
            render={<Link href={buildConsoleHref("/properties", currentQuery)} />}
          >
            Properties &amp; Units
            <ArrowRight className="size-3" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property</TableHead>
                <TableHead className="text-center">Occupancy</TableHead>
                <TableHead className="text-right">Income</TableHead>
                <TableHead className="text-right">Expenses</TableHead>
                <TableHead className="text-right">Tax</TableHead>
                <TableHead className="text-right">Net Profit</TableHead>
                <TableHead className="text-right">Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pnl.propertyPnl.map((row) => (
                <TableRow key={row.property.id}>
                  <TableCell>
                    <Link
                      href={buildConsoleHref("/", currentQuery, {
                        scope: `property:${row.property.id}`,
                      })}
                      className="font-medium hover:underline"
                    >
                      {row.property.name}
                    </Link>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {row.property.code} · {row.unitCount} unit(s)
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs">
                    <Badge
                      variant={
                        row.occupiedCount < row.unitCount
                          ? "secondary"
                          : "outline"
                      }
                      className="font-mono text-[10px]"
                    >
                      {row.occupiedCount}/{row.unitCount}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatMoneyFromGbp(row.incomeMinorGbp)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-rose-600 tabular-nums dark:text-rose-400">
                    {row.expenseMinorGbp > 0
                      ? `-${formatMoneyFromGbp(row.expenseMinorGbp)}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                    {row.taxMinorGbp > 0
                      ? `-${formatMoneyFromGbp(row.taxMinorGbp)}`
                      : "—"}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs font-semibold tabular-nums ${
                      row.netProfitMinorGbp >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {formatMoneyFromGbp(row.netProfitMinorGbp, { signed: true })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {row.incomeMinorGbp > 0 ? `${row.marginPct}%` : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Bottom 2-column Activity & Arrears */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
            <div>
              <CardTitle className="text-sm">
                Recent Cashbook Entries ({ctx.period.shortLabel})
              </CardTitle>
              <CardDescription className="text-xs">
                Latest income, expenses, and tax logged by team members
              </CardDescription>
            </div>
            <Button
              size="xs"
              variant="outline"
              nativeButton={false}
              render={<Link href={buildConsoleHref("/ledger", currentQuery)} />}
            >
              Open Full Cashbook
              <ArrowRight className="size-3" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Entry &amp; Property</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pnl.transactions.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-8 text-center text-xs text-muted-foreground"
                    >
                      No income, expenses, or tax recorded in {ctx.period.label}{" "}
                      yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  pnl.transactions.slice(0, 8).map((tx) => {
                    const isInc = tx.kind === "income"
                    const isTax = tx.kind === "tax"
                    return (
                      <TableRow key={`${tx.sourceTable}:${tx.id}`}>
                        <TableCell className="font-mono text-[11px] whitespace-nowrap">
                          {formatDisplayDate(tx.entryDate)}
                        </TableCell>
                        <TableCell className="max-w-[240px] whitespace-normal">
                          <div className="text-xs font-medium">{tx.title}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {tx.propertyName}
                            {tx.unitLabel ? ` · ${tx.unitLabel}` : ""} ·{" "}
                            {CATEGORY_LABELS[tx.category] ?? tx.category}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className="font-mono text-[10px]"
                          >
                            {tx.createdBy}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className={`text-right font-mono text-xs font-semibold tabular-nums ${
                            isInc
                              ? "text-emerald-600 dark:text-emerald-400"
                              : isTax
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {tx.kind === "note"
                            ? "—"
                            : isInc
                              ? `+${formatMoneyFromGbp(tx.amountMinorGbp)}`
                              : `-${formatMoneyFromGbp(tx.amountMinorGbp)}`}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-sm">
              <AlertTriangle className="size-4 text-rose-600" />
              Overdue Rent (Arrears)
            </CardTitle>
            <CardDescription className="text-xs">
              Active tenant overdue balances (excluding vacant units)
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit &amp; Tenant</TableHead>
                  <TableHead className="text-right">Overdue (Arrears)</TableHead>
                  {canEdit ? <TableHead className="text-right">Pay</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {model.arrearsWatchlist.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={canEdit ? 3 : 2}
                      className="py-8 text-center text-xs text-muted-foreground"
                    >
                      No active tenancy arrears in this scope.
                    </TableCell>
                  </TableRow>
                ) : (
                  model.arrearsWatchlist.slice(0, 7).map((snap) => (
                    <TableRow key={snap.unit.id}>
                      <TableCell>
                        <Link
                          href={buildConsoleHref(
                            `/units/${snap.unit.id}`,
                            currentQuery
                          )}
                          className="text-xs font-medium hover:underline"
                        >
                          {snap.unit.displayName}
                        </Link>
                        <div className="text-[10px] text-muted-foreground">
                          {snap.currentTenantDisplay}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                        -{formatMoneyFromGbp(snap.activeArrearsMinorGbp)}
                      </TableCell>
                      {canEdit ? (
                        <TableCell className="text-right">
                          <RecordPaymentDialog
                            taxYearId={ctx.taxYear.id}
                            properties={dataset.properties}
                            units={dataset.units}
                            tenancies={dataset.tenancies}
                            defaultUnitId={snap.unit.id}
                            trigger={
                              <Button size="xs" variant="outline">
                                Pay
                              </Button>
                            }
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
