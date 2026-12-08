import Link from "next/link"
import { Download, FileSpreadsheet } from "lucide-react"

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfirmDeleteDialog } from "@/features/arpms/components/confirm-delete-dialog"
import {
  EditFinancialEntryDialog,
  FinancialEntryDialog,
} from "@/features/arpms/components/financial-entry-dialog"
import {
  EditRentPaymentDialog,
  RecordPaymentDialog,
} from "@/features/arpms/components/record-payment-dialog"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { buildBusinessPnlSummary } from "@/features/arpms/services/pnl.service"
import type { BusinessLedgerRow } from "@/features/arpms/types/portfolio"
import { requireSession } from "@/features/auth/services/session.service"
import {
  canEditPortfolio,
  canPrintReports,
} from "@/features/auth/types/auth.types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function FinancialLedgerPage({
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

  const [dataset, pnl] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    buildBusinessPnlSummary({
      taxYear: ctx.taxYear,
      period: ctx.period,
      scope: ctx.scope,
    }),
  ])

  const unitIdSet = new Set(ctx.scope.unitIds)
  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const unitMap = new Map(dataset.units.map((u) => [u.id, u]))
  const tenancyMap = new Map(dataset.tenancies.map((t) => [t.id, t]))

  const rentPayments = dataset.allRentPayments
    .filter((p) => unitIdSet.has(p.unitId))
    .filter(
      (p) =>
        ctx.period.mode === "all" ||
        (p.paymentDate >= ctx.period.startDate &&
          p.paymentDate <= ctx.period.endDate)
    )
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))

  const otherIncomeRows = pnl.transactions.filter(
    (t) => t.kind === "income" && t.sourceTable === "operational_entry"
  )
  const expenseRows = pnl.transactions.filter(
    (t) => t.kind === "expense" || t.kind === "tax"
  )

  const totalRentAmountMinor = rentPayments.reduce(
    (s, p) => s + p.amountMinorGbp,
    0
  )
  const totalOtherIncomeMinor = otherIncomeRows.reduce(
    (s, r) => s + r.amountMinorGbp,
    0
  )
  const totalAmountMinor = totalRentAmountMinor + totalOtherIncomeMinor
  const totalCommissionMinor = rentPayments.reduce(
    (s, p) => s + (p.commissionMinorGbp ?? 0),
    0
  )
  const totalNettMinor = Math.max(0, totalAmountMinor - totalCommissionMinor)
  const totalExpensesMinor = expenseRows.reduce(
    (s, r) => s + r.amountMinorGbp,
    0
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

  const rawTab = pickParam(sp.tab)
  const defaultTab = rawTab === "expenses" ? "expenses" : "income"

  const exportHref = buildConsoleHref("/api/export/cashbook", {
    scope: pickParam(sp.scope),
    mode: ctx.period.mode,
    month: ctx.period.yearMonth,
    week: ctx.period.weekStart,
    year: ctx.period.yearValue,
    from: ctx.period.startDate,
    to: ctx.period.endDate,
  })

  return (
    <div className="space-y-5">
      {/* Simple Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              Income &amp; Expenses
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {ctx.period.label}
            </Badge>
            <Button
              size="xs"
              variant={ctx.period.mode === "all" ? "default" : "outline"}
              nativeButton={false}
              render={
                <Link
                  href={buildConsoleHref("/ledger", currentQuery, {
                    mode: ctx.period.mode === "all" ? "monthly" : "all",
                  })}
                />
              }
            >
              {ctx.period.mode === "all" ? "Showing All Dates" : "Show All Dates"}
            </Button>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Income (Tenant, Amount, Commission, Nett, Notes) and Expenses (Flat,
            Address, Amount, Description, Notes).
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
          {canPrint ? (
            <>
              <Button
                size="sm"
                variant="outline"
                nativeButton={false}
                render={<a href={exportHref} download />}
              >
                <Download className="size-3.5" />
                CSV
              </Button>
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
                Print A4
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* Simple Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-[11px] uppercase tracking-wider">
              Income (Amount)
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(totalAmountMinor)}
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
              {formatMoneyFromGbp(totalNettMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-[11px] uppercase tracking-wider">
              Expenses
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
              {formatMoneyFromGbp(totalExpensesMinor)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Two Clean Tabs: Income | Expenses */}
      <Tabs defaultValue={defaultTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="income">
            Income ({rentPayments.length + otherIncomeRows.length})
          </TabsTrigger>
          <TabsTrigger value="expenses">
            Expenses ({expenseRows.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="income">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-sm">Income</CardTitle>
              <CardDescription className="text-xs">
                Tenant, Flat &amp; Address, Amount, Commission, Nett &amp; Notes
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Flat &amp; Address</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead className="text-right">Nett</TableHead>
                    <TableHead>Notes</TableHead>
                    {canEdit ? (
                      <TableHead className="text-right">Actions</TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rentPayments.length === 0 && otherIncomeRows.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={canEdit ? 8 : 7}
                        className="py-8 text-center text-xs text-muted-foreground"
                      >
                        No income recorded for {ctx.period.label}.
                      </TableCell>
                    </TableRow>
                  ) : (
                    <>
                      {rentPayments.map((p) => {
                        const unit = unitMap.get(p.unitId)
                        const prop = unit
                          ? propMap.get(unit.propertyId)
                          : undefined
                        const tenant = p.tenancyId
                          ? tenancyMap.get(p.tenancyId)
                          : undefined
                        const comm = p.commissionMinorGbp ?? 0
                        const nett =
                          p.netMinorGbp ?? Math.max(0, p.amountMinorGbp - comm)
                        const ledgerRow: BusinessLedgerRow = {
                          id: p.id,
                          sourceTable: "rent_payment",
                          entryDate: p.paymentDate,
                          kind: "income",
                          category: "rent",
                          propertyId: prop?.id ?? "",
                          propertyName: prop?.name ?? "",
                          unitId: p.unitId,
                          unitLabel: unit?.unitLabel,
                          title: `Rent — ${unit?.displayName ?? p.unitId}`,
                          amountMinorGbp: p.amountMinorGbp,
                          paymentMethod: p.paymentMethod,
                          referenceNo: p.referenceNo,
                          party: tenant?.displayName ?? p.payerType,
                          notes: p.notes,
                          createdBy: p.createdBy ?? "system",
                          updatedBy: p.updatedBy,
                          createdAt: p.createdAt,
                        }
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-mono text-xs whitespace-nowrap">
                              {formatDisplayDate(p.paymentDate)}
                            </TableCell>
                            <TableCell className="text-xs font-medium">
                              {tenant?.displayName ?? "—"}
                            </TableCell>
                            <TableCell>
                              <div className="text-xs font-medium">
                                {unit?.unitLabel ?? "—"}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {prop?.name ?? ""}
                              </div>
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
                            <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                              {p.notes || p.referenceNo || "—"}
                            </TableCell>
                            {canEdit ? (
                              <TableCell className="text-right">
                                <div className="inline-flex items-center justify-end gap-1">
                                  <EditRentPaymentDialog
                                    row={ledgerRow}
                                    properties={dataset.properties}
                                    units={dataset.units}
                                    tenancies={dataset.tenancies}
                                    commissionMinorGbp={comm}
                                    netMinorGbp={nett}
                                  />
                                  <ConfirmDeleteDialog
                                    entityType="rent_payment"
                                    entityId={p.id}
                                    title={`Delete income from ${tenant?.displayName ?? unit?.unitLabel ?? "Tenant"}?`}
                                    description={`Removes the ${formatMoneyFromGbp(p.amountMinorGbp)} income entry.`}
                                  />
                                </div>
                              </TableCell>
                            ) : null}
                          </TableRow>
                        )
                      })}

                      {otherIncomeRows.map((row) => (
                        <TableRow key={`op:${row.id}`}>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {formatDisplayDate(row.entryDate)}
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {row.party || "Other Income"}
                          </TableCell>
                          <TableCell>
                            <div className="text-xs font-medium">
                              {row.unitLabel || "Whole Property"}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {row.propertyName}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs tabular-nums">
                            {formatMoneyFromGbp(row.amountMinorGbp)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-muted-foreground">
                            —
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                            {formatMoneyFromGbp(row.amountMinorGbp)}
                          </TableCell>
                          <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                            {row.title}
                            {row.notes ? ` · ${row.notes}` : ""}
                          </TableCell>
                          {canEdit ? (
                            <TableCell className="text-right">
                              <div className="inline-flex items-center justify-end gap-1">
                                <EditFinancialEntryDialog
                                  row={row}
                                  properties={dataset.properties}
                                  units={dataset.units}
                                />
                                <ConfirmDeleteDialog
                                  entityType="operational_entry"
                                  entityId={row.id}
                                  title={`Delete "${row.title}"?`}
                                  description="Removes this entry from the ledger."
                                />
                              </div>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      ))}
                    </>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-sm">Expenses (Exps)</CardTitle>
              <CardDescription className="text-xs">
                Flat, Address, Amount, Description &amp; Notes
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Flat</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Notes</TableHead>
                    {canEdit ? (
                      <TableHead className="text-right">Actions</TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenseRows.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={canEdit ? 7 : 6}
                        className="py-8 text-center text-xs text-muted-foreground"
                      >
                        No expenses recorded for {ctx.period.label}.
                      </TableCell>
                    </TableRow>
                  ) : (
                    expenseRows.map((row) => (
                        <TableRow key={`${row.sourceTable}:${row.id}`}>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {formatDisplayDate(row.entryDate)}
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {row.unitLabel || "Whole Property"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {row.propertyName}
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {row.title}
                            {row.kind === "tax" ? (
                              <Badge
                                variant="outline"
                                className="ml-1.5 font-mono text-[9px] uppercase"
                              >
                                Tax
                              </Badge>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                            {formatMoneyFromGbp(row.amountMinorGbp)}
                          </TableCell>
                          <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                            {row.notes || "—"}
                          </TableCell>
                          {canEdit ? (
                            <TableCell className="text-right">
                              <div className="inline-flex items-center justify-end gap-1">
                                <EditFinancialEntryDialog
                                  row={row}
                                  properties={dataset.properties}
                                  units={dataset.units}
                                />
                                <ConfirmDeleteDialog
                                  entityType="operational_entry"
                                  entityId={row.id}
                                  title={`Delete "${row.title}"?`}
                                  description="Removes this entry from the ledger."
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
        </TabsContent>
      </Tabs>
    </div>
  )
}
