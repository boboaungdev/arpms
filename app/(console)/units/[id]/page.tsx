import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowLeft,
  CalendarRange,
  FileSpreadsheet,
  Receipt,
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
import { BusinessCashbookTable } from "@/features/arpms/components/business-cashbook-table"
import { ComplianceRowActions } from "@/features/arpms/components/compliance-and-notes-panels"
import { ConfirmDeleteDialog } from "@/features/arpms/components/confirm-delete-dialog"
import { FinancialEntryDialog } from "@/features/arpms/components/financial-entry-dialog"
import {
  EditTenancyDialog,
  EditUnitDialog,
  MoveInTenantDialog,
} from "@/features/arpms/components/property-unit-dialogs"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { listComplianceViews } from "@/features/arpms/services/compliance.service"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { getUnitSnapshotById } from "@/features/arpms/services/ledger-math.service"
import { buildBusinessPnlSummary } from "@/features/arpms/services/pnl.service"
import { requireSession } from "@/features/auth/services/session.service"
import {
  canEditPortfolio,
  canPrintReports,
} from "@/features/auth/types/auth.types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function UnitDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<ArpmsSearchParams>
}) {
  const { id } = await params
  const sp = await searchParams
  const [session, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext(sp, { forcedScopeKey: `unit:${id}` }),
  ])
  const canEdit = canEditPortfolio(session.user.role)
  const canPrint = canPrintReports(session.user.role)

  const [dataset, snap, compliance, unitPnl] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    getUnitSnapshotById(id, ctx.taxYear.id),
    listComplianceViews(ctx.taxYear, [id]),
    buildBusinessPnlSummary({
      taxYear: ctx.taxYear,
      period: {
        ...ctx.period,
        mode: "yearly",
        startDate: ctx.taxYear.startDate,
        endDate: ctx.taxYear.endDate,
        label: `Financial Year (${ctx.taxYear.label})`,
        shortLabel: ctx.taxYear.shortCode,
      },
      scope: ctx.scope,
    }),
  ])

  if (!snap) notFound()
  const unit = snap.unit
  const monthlyRentMinor =
    snap.activeTenancy?.agreedPcmMinorGbp ??
    Math.round((snap.unit.weeklyRentMinorGbp * 52) / 12)

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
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
        <div>
          <div className="mb-1">
            <Link
              href={buildConsoleHref("/properties", currentQuery)}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3" />
              Back to Properties &amp; Units
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {snap.unit.displayName}
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {snap.property.name} · {snap.unit.floor}
            </Badge>
            <Badge
              variant={
                snap.occupancyStatus === "vacant" ? "secondary" : "outline"
              }
              className="text-[11px]"
            >
              {snap.occupancyStatus === "occupied"
                ? `Occupied: ${snap.currentTenantDisplay}`
                : snap.occupancyStatus === "notice_given"
                  ? `Notice Given: ${snap.currentTenantDisplay}`
                  : "Vacant Unit (Void)"}
            </Badge>
          </div>
          {snap.unit.notes ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {snap.unit.notes}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <>
              <RecordPaymentDialog
                taxYearId={ctx.taxYear.id}
                properties={dataset.properties}
                units={dataset.units}
                tenancies={dataset.tenancies}
                defaultUnitId={unit.id}
              />
              <FinancialEntryDialog
                properties={dataset.properties}
                units={dataset.units}
                defaultPropertyId={unit.propertyId}
                defaultUnitId={unit.id}
                defaultKind="expense"
                triggerLabel="Add Income / Expense / Tax"
                triggerVariant="outline"
              />
              {snap.activeTenancy ? (
                <EditTenancyDialog tenancy={snap.activeTenancy} />
              ) : null}
              <EditUnitDialog
                properties={dataset.properties}
                unit={unit}
                trigger={
                  <Button size="sm" variant="outline">
                    Edit Unit
                  </Button>
                }
              />
              <MoveInTenantDialog
                properties={dataset.properties}
                units={dataset.units}
                defaultUnitId={unit.id}
                trigger={
                  <Button size="sm" variant="outline">
                    {snap.activeTenancy
                      ? "New Tenant Move-In"
                      : "Move In Tenant"}
                  </Button>
                }
              />
              <ConfirmDeleteDialog
                entityType="unit"
                entityId={unit.id}
                title={`Delete ${unit.displayName}?`}
                description={`Permanently delete "${unit.displayName}" and all associated tenancies and payment records?`}
                confirmLabel="Delete Unit"
                redirectTo="/properties"
                trigger={
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-destructive/40 text-destructive hover:bg-destructive/10"
                  >
                    Delete Unit
                  </Button>
                }
              />
            </>
          ) : null}
          {canPrint ? (
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={
                <Link
                  href={buildConsoleHref("/reports", currentQuery, {
                    template: "pnl_statement",
                    scope: `unit:${unit.id}`,
                  })}
                />
              }
            >
              <FileSpreadsheet className="size-3.5" />
              Print A4 Profit &amp; Loss (P&amp;L)
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Monthly Rent (PCM)
            </div>
            <div className="font-mono text-lg font-semibold tabular-nums">
              {formatMoneyFromGbp(monthlyRentMinor)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {snap.unit.unitType === "shop"
                ? "Commercial Shop"
                : "Residential Flat"}
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Total Income ({ctx.taxYear.label})
            </div>
            <div className="font-mono text-lg font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(unitPnl.totals.grossIncomeMinorGbp)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Last rent:{" "}
              {snap.lastPaymentDate
                ? `${formatDisplayDate(snap.lastPaymentDate)} (${formatMoneyFromGbp(
                    snap.lastPaymentMinorGbp
                  )})`
                : "No rent logged yet"}
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Expenses &amp; Tax ({ctx.taxYear.label})
            </div>
            <div className="font-mono text-lg font-semibold text-rose-600 tabular-nums dark:text-rose-400">
              {formatMoneyFromGbp(
                unitPnl.totals.expenseMinorGbp +
                  unitPnl.totals.effectiveTaxMinorGbp
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Expenses {formatMoneyFromGbp(unitPnl.totals.expenseMinorGbp)} ·
              Tax {formatMoneyFromGbp(unitPnl.totals.effectiveTaxMinorGbp)}
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Net Profit ({ctx.taxYear.label})
            </div>
            <div
              className={`font-mono text-lg font-semibold tabular-nums ${
                unitPnl.totals.netProfitMinorGbp >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatMoneyFromGbp(unitPnl.totals.netProfitMinorGbp, {
                signed: true,
              })}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Profit margin {unitPnl.totals.netMarginPct}%
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Tenant Balance / Vacancy Loss (Void)
            </div>
            <div
              className={`font-mono text-lg font-semibold tabular-nums ${
                snap.activeBalanceMinorGbp < 0
                  ? "text-rose-600 dark:text-rose-400"
                  : snap.activeBalanceMinorGbp > 0
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-foreground"
              }`}
            >
              {snap.activeTenancy
                ? formatMoneyFromGbp(snap.activeBalanceMinorGbp, {
                    signed: true,
                  })
                : "Vacant (Void)"}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {snap.activeArrearsMinorGbp > 0
                ? "Overdue rent (arrears)"
                : snap.voidLossMinorGbp > 0
                  ? `Vacancy loss: ${formatMoneyFromGbp(snap.voidLossMinorGbp)}`
                  : "Up to date"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tenancy Spells & Deposits */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-sm">
            Tenancy History &amp; Deposits
          </CardTitle>
          <CardDescription className="text-xs">
            Each tenancy tracks its own Opening Balance, Charged Rent, Rent
            Paid, Closing Balance, and Deposit / Bond separately.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant(s)</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Monthly Rent (PCM)</TableHead>
                <TableHead className="text-right">Opening Balance</TableHead>
                <TableHead className="text-right">Closing Balance</TableHead>
                <TableHead className="text-right">Deposit / Bond</TableHead>
                {canEdit ? (
                  <TableHead className="text-right">Actions</TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {snap.tenancySummaries.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={canEdit ? 8 : 7}
                    className="py-5 text-center text-xs text-muted-foreground"
                  >
                    No tenancies recorded for this unit yet.
                  </TableCell>
                </TableRow>
              ) : (
                snap.tenancySummaries.map((ts) => (
                  <TableRow key={ts.tenancy.id}>
                    <TableCell className="font-medium">
                      <div>{ts.tenancy.displayName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {ts.tenancy.paymentSource === "housing_benefit"
                          ? "Housing Benefit / Universal Credit (UC)"
                          : ts.tenancy.paymentSource.replace("_", " ")}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {formatDisplayDate(ts.tenancy.startDate)} →{" "}
                      {ts.tenancy.endDate
                        ? formatDisplayDate(ts.tenancy.endDate)
                        : "Present"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          ts.tenancy.status === "ended"
                            ? "secondary"
                            : "outline"
                        }
                        className="text-[10px]"
                      >
                        {ts.tenancy.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatMoneyFromGbp(
                        ts.tenancy.agreedPcmMinorGbp ??
                          Math.round((ts.tenancy.weeklyRentMinorGbp * 52) / 12)
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatMoneyFromGbp(ts.openingBalanceMinorGbp, {
                        signed: true,
                      })}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-xs font-semibold tabular-nums ${
                        ts.closingBalanceMinorGbp < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-sky-600 dark:text-sky-400"
                      }`}
                    >
                      {formatMoneyFromGbp(ts.closingBalanceMinorGbp, {
                        signed: true,
                      })}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {ts.tenancy.depositMinorGbp > 0 ? (
                        <div>
                          <div>
                            {formatMoneyFromGbp(ts.tenancy.depositMinorGbp)}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            {ts.tenancy.depositHolder}
                          </div>
                        </div>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    {canEdit ? (
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <EditTenancyDialog tenancy={ts.tenancy} />
                          <ConfirmDeleteDialog
                            entityType="tenancy"
                            entityId={ts.tenancy.id}
                            title={`Remove ${ts.tenancy.displayName}?`}
                            description={`Remove tenancy record for "${ts.tenancy.displayName}"?`}
                            confirmLabel="Remove Tenancy"
                          />
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Monthly Profit & Loss (P&L) Breakdown */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <CalendarRange className="size-4" />
            Monthly Profit &amp; Loss (P&amp;L) Summary — Financial Year (
            {ctx.taxYear.label})
          </CardTitle>
          <CardDescription className="text-xs">
            Month-by-month Income, Expenses, Tax, and Net Profit for{" "}
            {unit.displayName}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Income</TableHead>
                <TableHead className="text-right">Expenses</TableHead>
                <TableHead className="text-right">Tax</TableHead>
                <TableHead className="text-right">Net Profit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {unitPnl.monthlySeries.map((pt) => (
                <TableRow key={pt.yearMonth}>
                  <TableCell className="text-xs font-medium">
                    {pt.label}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-emerald-600 tabular-nums dark:text-emerald-400">
                    {pt.incomeMinorGbp > 0
                      ? formatMoneyFromGbp(pt.incomeMinorGbp)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-rose-600 tabular-nums dark:text-rose-400">
                    {pt.expenseMinorGbp > 0
                      ? `-${formatMoneyFromGbp(pt.expenseMinorGbp)}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                    {pt.taxMinorGbp > 0
                      ? `-${formatMoneyFromGbp(pt.taxMinorGbp)}`
                      : "—"}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs font-semibold tabular-nums ${
                      pt.netProfitMinorGbp > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : pt.netProfitMinorGbp < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-muted-foreground"
                    }`}
                  >
                    {pt.incomeMinorGbp === 0 &&
                    pt.expenseMinorGbp === 0 &&
                    pt.taxMinorGbp === 0
                      ? "—"
                      : formatMoneyFromGbp(pt.netProfitMinorGbp, {
                          signed: true,
                        })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Unit Compliance */}
      {compliance.length > 0 ? (
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldAlert className="size-4 text-amber-600" />
              Unit &amp; Building Compliance Certificates ({compliance.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-3 text-xs">
            {compliance.map((c) => (
              <div
                key={c.record.id}
                className="flex flex-wrap items-center justify-between gap-2 border border-border px-3 py-2"
              >
                <div>
                  <div className="font-medium">{c.record.title}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {c.record.providerName} · Ref: {c.record.referenceNumber} ·
                    Expires {formatDisplayDate(c.record.expiryDate)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={c.status === "valid" ? "outline" : "destructive"}
                    className="font-mono text-[10px]"
                  >
                    {c.status.replace("_", " ")}
                  </Badge>
                  {canEdit ? (
                    <ComplianceRowActions
                      record={c.record}
                      properties={dataset.properties}
                      units={dataset.units}
                      needsAction={c.status !== "valid"}
                    />
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Full Unit Cashbook (Editable + Deletable) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Receipt className="size-4" />
            Unit Transactions — Financial Year ({ctx.taxYear.label}) (
            {unitPnl.transactions.length})
          </h2>
          {canEdit ? (
            <span className="text-[11px] text-muted-foreground">
              Every rent payment, income, expense, tax, and note can be edited
              or deleted below.
            </span>
          ) : null}
        </div>
        <BusinessCashbookTable
          rows={unitPnl.transactions}
          properties={dataset.properties}
          units={dataset.units}
          tenancies={dataset.tenancies}
          canEdit={canEdit}
        />
      </div>
    </div>
  )
}
