import Link from "next/link"
import {
  ArrowRight,
  Building2,
  FileSpreadsheet,
  Receipt,
  ShieldAlert,
  Users,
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
import { FinancialEntryDialog } from "@/features/arpms/components/financial-entry-dialog"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { listComplianceViews } from "@/features/arpms/services/compliance.service"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { buildBusinessPnlSummary } from "@/features/arpms/services/pnl.service"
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

  const [dataset, pnl, compliance] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    buildBusinessPnlSummary({
      taxYear: ctx.taxYear,
      period: ctx.period,
      scope: ctx.scope,
    }),
    listComplianceViews(ctx.taxYear, ctx.scope.unitIds),
  ])

  const unitIdSet = new Set(ctx.scope.unitIds)
  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const unitMap = new Map(dataset.units.map((u) => [u.id, u]))
  const tenancyMap = new Map(dataset.tenancies.map((t) => [t.id, t]))

  const periodPayments = dataset.allRentPayments
    .filter((p) => unitIdSet.has(p.unitId))
    .filter(
      (p) =>
        ctx.period.mode === "all" ||
        (p.paymentDate >= ctx.period.startDate &&
          p.paymentDate <= ctx.period.endDate)
    )
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))

  const totalCommissionMinor = periodPayments.reduce(
    (sum, p) => sum + (p.commissionMinorGbp ?? 0),
    0
  )
  const totalIncomeMinor = pnl.totals.grossIncomeMinorGbp
  const totalNettIncomeMinor = Math.max(
    0,
    totalIncomeMinor - totalCommissionMinor
  )
  const totalExpenseMinor = pnl.totals.expenseMinorGbp
  const netBalanceMinor =
    totalNettIncomeMinor - totalExpenseMinor - pnl.totals.effectiveTaxMinorGbp

  const scopedPropIds = new Set(
    dataset.units.filter((u) => unitIdSet.has(u.id)).map((u) => u.propertyId)
  )
  const totalMortgageMinor = dataset.properties
    .filter((p) => scopedPropIds.has(p.id))
    .reduce((sum, p) => sum + (p.mortgageAmountMinorGbp ?? 0), 0)

  const recentExpenses = pnl.transactions
    .filter((t) => t.kind === "expense")
    .slice(0, 8)
  const recentIncome = periodPayments.slice(0, 8)
  const dueCerts = compliance.filter((c) => c.status !== "valid").slice(0, 8)

  const activeTenantsCount = dataset.tenancies.filter(
    (t) => t.status !== "ended" && unitIdSet.has(t.unitId)
  ).length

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
      {/* Simple Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {ctx.scope.scopeLabel}
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {ctx.period.label}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {dataset.properties.length} properties · {dataset.units.length} flats ·{" "}
            {activeTenantsCount} active tenants
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <>
              <RecordPaymentDialog
                properties={dataset.properties}
                units={dataset.units}
                tenancies={dataset.tenancies}
                existingPayments={dataset.allRentPayments}
                taxYearId={ctx.taxYear.id}
                triggerLabel="Add Income"
              />
              <FinancialEntryDialog
                properties={dataset.properties}
                units={dataset.units}
                defaultKind="expense"
                triggerLabel="Add Expense"
                triggerVariant="outline"
              />
            </>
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
            {canPrint ? "Print A4" : "View Report"}
          </Button>
        </div>
      </div>

      {/* Simple 6-Metric Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-[11px] uppercase tracking-wider">
              Collected (Gross)
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(totalIncomeMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-[11px] uppercase tracking-wider">
              Commission
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
              {formatMoneyFromGbp(totalCommissionMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-[11px] uppercase tracking-wider">
              Nett Income
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
              {formatMoneyFromGbp(totalNettIncomeMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-[11px] uppercase tracking-wider">
              Expenses
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
              {formatMoneyFromGbp(totalExpenseMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-[11px] uppercase tracking-wider">
              Mortgage
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-sky-600 tabular-nums dark:text-sky-400">
              {formatMoneyFromGbp(totalMortgageMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-[11px] uppercase tracking-wider">
              Nett Balance
            </CardDescription>
            <CardTitle
              className={`font-mono text-xl font-bold tabular-nums ${
                netBalanceMinor >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatMoneyFromGbp(netBalanceMinor, { signed: true })}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href={buildConsoleHref("/properties", currentQuery)}
          className="flex items-center justify-between border border-border bg-card p-3 transition-colors hover:bg-muted/50"
        >
          <div className="flex items-center gap-2.5">
            <Building2 className="size-4 text-muted-foreground" />
            <div>
              <div className="text-xs font-semibold">Properties &amp; Flats</div>
              <div className="text-[11px] text-muted-foreground">
                Address, Flats, Mortgage
              </div>
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground" />
        </Link>

        <Link
          href={buildConsoleHref("/tenancies", currentQuery)}
          className="flex items-center justify-between border border-border bg-card p-3 transition-colors hover:bg-muted/50"
        >
          <div className="flex items-center gap-2.5">
            <Users className="size-4 text-muted-foreground" />
            <div>
              <div className="text-xs font-semibold">Tenants</div>
              <div className="text-[11px] text-muted-foreground">
                Name, Flat, Rent, Deposit
              </div>
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground" />
        </Link>

        <Link
          href={buildConsoleHref("/compliance", currentQuery)}
          className="flex items-center justify-between border border-border bg-card p-3 transition-colors hover:bg-muted/50"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="size-4 text-muted-foreground" />
            <div>
              <div className="text-xs font-semibold">Certificates</div>
              <div className="text-[11px] text-muted-foreground">
                {dueCerts.length > 0
                  ? `${dueCerts.length} expiring / expired`
                  : "All certificates valid"}
              </div>
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground" />
        </Link>

        <Link
          href={buildConsoleHref("/ledger", currentQuery)}
          className="flex items-center justify-between border border-border bg-card p-3 transition-colors hover:bg-muted/50"
        >
          <div className="flex items-center gap-2.5">
            <Receipt className="size-4 text-muted-foreground" />
            <div>
              <div className="text-xs font-semibold">Income &amp; Expenses</div>
              <div className="text-[11px] text-muted-foreground">
                Amount, Commission, Nett
              </div>
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground" />
        </Link>
      </div>

      {/* Simple Income & Expenses Side-by-Side */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
            <div>
              <CardTitle className="text-sm">Recent Income</CardTitle>
              <CardDescription className="text-xs">
                Tenant, Amount, Commission &amp; Nett ({ctx.period.label})
              </CardDescription>
            </div>
            <Button
              size="xs"
              variant="outline"
              nativeButton={false}
              render={<Link href={buildConsoleHref("/ledger", currentQuery, { tab: "income" })} />}
            >
              View All
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant / Flat</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Comm.</TableHead>
                  <TableHead className="text-right">Nett</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentIncome.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-6 text-center text-xs text-muted-foreground">
                      No income recorded for {ctx.period.label}.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentIncome.map((p) => {
                    const unit = unitMap.get(p.unitId)
                    const prop = unit ? propMap.get(unit.propertyId) : undefined
                    const tenant = p.tenancyId ? tenancyMap.get(p.tenancyId) : undefined
                    const comm = p.commissionMinorGbp ?? 0
                    const nett = p.netMinorGbp ?? Math.max(0, p.amountMinorGbp - comm)
                    return (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div className="text-xs font-medium">
                            {tenant?.displayName ?? unit?.unitLabel ?? "Tenant"}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {unit?.unitLabel ?? ""} · {prop?.name ?? ""} ·{" "}
                            {formatDisplayDate(p.paymentDate)}
                          </div>
                          {p.notes ? (
                            <div className="text-[11px] text-muted-foreground">
                              {p.notes}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums">
                          {formatMoneyFromGbp(p.amountMinorGbp)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                          {comm > 0 ? formatMoneyFromGbp(comm) : "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                          {formatMoneyFromGbp(nett)}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
            <div>
              <CardTitle className="text-sm">Recent Expenses</CardTitle>
              <CardDescription className="text-xs">
                Flat, Address, Description &amp; Amount ({ctx.period.label})
              </CardDescription>
            </div>
            <Button
              size="xs"
              variant="outline"
              nativeButton={false}
              render={<Link href={buildConsoleHref("/ledger", currentQuery, { tab: "expenses" })} />}
            >
              View All
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Flat &amp; Address</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentExpenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-6 text-center text-xs text-muted-foreground">
                      No expenses recorded for {ctx.period.label}.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentExpenses.map((e) => (
                    <TableRow key={`${e.sourceTable}:${e.id}`}>
                      <TableCell>
                        <div className="text-xs font-medium">
                          {e.unitLabel || "Whole Property"}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {e.propertyName} · {formatDisplayDate(e.entryDate)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs">{e.title}</div>
                        {e.notes ? (
                          <div className="text-[11px] text-muted-foreground">
                            {e.notes}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                        {formatMoneyFromGbp(e.amountMinorGbp)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Expiring Certificates (only shown if any are due/expired) */}
      {dueCerts.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
            <div>
              <CardTitle className="text-sm">Certificates Needing Attention</CardTitle>
              <CardDescription className="text-xs">
                Expired or expiring within 45 days
              </CardDescription>
            </div>
            <Button
              size="xs"
              variant="outline"
              nativeButton={false}
              render={<Link href={buildConsoleHref("/compliance", currentQuery)} />}
            >
              Manage Certificates
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Property / Flat</TableHead>
                  <TableHead>Certificate</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dueCerts.map((c) => (
                  <TableRow key={c.record.id}>
                    <TableCell className="text-xs font-medium">
                      {c.unit ? c.unit.displayName : c.property.name}
                    </TableCell>
                    <TableCell className="text-xs">{c.record.title}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatDisplayDate(c.record.expiryDate)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={c.status === "expired" ? "destructive" : "secondary"}
                        className="font-mono text-[10px] uppercase"
                      >
                        {c.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
