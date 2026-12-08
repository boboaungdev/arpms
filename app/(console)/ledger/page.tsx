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

  const incomeItems = rentPayments.map((p) => {
    const unit = unitMap.get(p.unitId)
    const prop = unit ? propMap.get(unit.propertyId) : undefined
    const tenant = p.tenancyId ? tenancyMap.get(p.tenancyId) : undefined
    const comm = p.commissionMinorGbp ?? 0
    const nett = p.netMinorGbp ?? Math.max(0, p.amountMinorGbp - comm)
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
    return { p, unit, prop, tenant, comm, nett, ledgerRow }
  })

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              Income &amp; Expenses
            </h1>
            <Badge variant="outline" className="font-mono text-xs">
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
          <p className="mt-1 text-sm text-muted-foreground">
            Income (Tenant, Amount, Commission, Nett) and Expenses (Flat,
            Address, Amount, Description).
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs uppercase tracking-wider">
              Collected (Amount)
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(totalAmountMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs uppercase tracking-wider">
              Commission
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
              {formatMoneyFromGbp(totalCommissionMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs uppercase tracking-wider">
              Nett Income
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
              {formatMoneyFromGbp(totalNettMinor)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs uppercase tracking-wider">
              Expenses
            </CardDescription>
            <CardTitle className="font-mono text-xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
              {formatMoneyFromGbp(totalExpensesMinor)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue={defaultTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="income">
            Income ({incomeItems.length + otherIncomeRows.length})
          </TabsTrigger>
          <TabsTrigger value="expenses">
            Expenses ({expenseRows.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="income">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-base">Income</CardTitle>
              <CardDescription className="text-xs">
                Tenant, Flat &amp; Address, Amount, Commission, Nett &amp; Notes
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {/* Mobile Cards (< md) */}
              <div className="divide-y divide-border md:hidden">
                {incomeItems.length === 0 && otherIncomeRows.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No income recorded for {ctx.period.label}.
                  </p>
                ) : (
                  <>
                    {incomeItems.map(({ p, unit, prop, tenant, comm, nett, ledgerRow }) => (
                      <div key={p.id} className="space-y-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold">
                              {tenant?.displayName ?? "Tenant"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {unit?.unitLabel ?? "—"} · {prop?.name ?? ""} ·{" "}
                              {formatDisplayDate(p.paymentDate)}
                            </div>
                          </div>
                          <div className="text-right font-mono">
                            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                              Nett {formatMoneyFromGbp(nett)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Amt {formatMoneyFromGbp(p.amountMinorGbp)}
                              {comm > 0 ? ` · Comm ${formatMoneyFromGbp(comm)}` : ""}
                            </div>
                          </div>
                        </div>
                        {p.notes || p.referenceNo ? (
                          <p className="text-xs text-muted-foreground">
                            {p.notes || p.referenceNo}
                          </p>
                        ) : null}
                        {canEdit ? (
                          <div className="flex items-center justify-end gap-2 pt-1">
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
                        ) : null}
                      </div>
                    ))}
                    {otherIncomeRows.map((row) => (
                      <div key={`op:${row.id}`} className="space-y-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold">
                              {row.party || "Other Income"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {row.unitLabel || "Whole Property"} · {row.propertyName} ·{" "}
                              {formatDisplayDate(row.entryDate)}
                            </div>
                          </div>
                          <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                            {formatMoneyFromGbp(row.amountMinorGbp)}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {row.title}
                          {row.notes ? ` · ${row.notes}` : ""}
                        </p>
                        {canEdit ? (
                          <div className="flex items-center justify-end gap-2 pt-1">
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
                        ) : null}
                      </div>
                    ))}
                  </>
                )}
              </div>

              {/* Desktop / 720p Slim Table (md+) */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tenant &amp; Date</TableHead>
                      <TableHead>Flat &amp; Address</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Commission</TableHead>
                      <TableHead className="text-right">Nett</TableHead>
                      {canEdit ? (
                        <TableHead className="text-right">Actions</TableHead>
                      ) : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {incomeItems.length === 0 && otherIncomeRows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={canEdit ? 6 : 5}
                          className="py-8 text-center text-sm text-muted-foreground"
                        >
                          No income recorded for {ctx.period.label}.
                        </TableCell>
                      </TableRow>
                    ) : (
                      <>
                        {incomeItems.map(({ p, unit, prop, tenant, comm, nett, ledgerRow }) => (
                          <TableRow key={p.id}>
                            <TableCell>
                              <div className="font-medium">
                                {tenant?.displayName ?? "—"}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {formatDisplayDate(p.paymentDate)}
                                {p.notes || p.referenceNo
                                  ? ` · ${p.notes || p.referenceNo}`
                                  : ""}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">
                                {unit?.unitLabel ?? "—"}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {prop?.name ?? ""}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-mono tabular-nums">
                              {formatMoneyFromGbp(p.amountMinorGbp)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-amber-600 tabular-nums dark:text-amber-400">
                              {comm > 0 ? formatMoneyFromGbp(comm) : "—"}
                            </TableCell>
                            <TableCell className="text-right font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                              {formatMoneyFromGbp(nett)}
                            </TableCell>
                            {canEdit ? (
                              <TableCell className="text-right">
                                <div className="inline-flex items-center justify-end gap-2">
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
                        ))}

                        {otherIncomeRows.map((row) => (
                          <TableRow key={`op:${row.id}`}>
                            <TableCell>
                              <div className="font-medium">
                                {row.party || "Other Income"}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {formatDisplayDate(row.entryDate)} · {row.title}
                                {row.notes ? ` (${row.notes})` : ""}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">
                                {row.unitLabel || "Whole Property"}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {row.propertyName}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-mono tabular-nums">
                              {formatMoneyFromGbp(row.amountMinorGbp)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-muted-foreground">
                              —
                            </TableCell>
                            <TableCell className="text-right font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                              {formatMoneyFromGbp(row.amountMinorGbp)}
                            </TableCell>
                            {canEdit ? (
                              <TableCell className="text-right">
                                <div className="inline-flex items-center justify-end gap-2">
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
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-base">Expenses (Exps)</CardTitle>
              <CardDescription className="text-xs">
                Flat, Address, Amount, Description &amp; Notes
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {/* Mobile Cards (< md) */}
              <div className="divide-y divide-border md:hidden">
                {expenseRows.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No expenses recorded for {ctx.period.label}.
                  </p>
                ) : (
                  expenseRows.map((row) => (
                    <div key={`m:${row.sourceTable}:${row.id}`} className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold">{row.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {row.unitLabel || "Whole Property"} · {row.propertyName} ·{" "}
                            {formatDisplayDate(row.entryDate)}
                          </div>
                        </div>
                        <div className="font-mono text-sm font-bold text-rose-600 dark:text-rose-400">
                          {formatMoneyFromGbp(row.amountMinorGbp)}
                        </div>
                      </div>
                      {row.notes ? (
                        <p className="text-xs text-muted-foreground">{row.notes}</p>
                      ) : null}
                      {canEdit ? (
                        <div className="flex items-center justify-end gap-2 pt-1">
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
                      ) : null}
                    </div>
                  ))
                )}
              </div>

              {/* Desktop / 720p Slim Table (md+) */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Flat &amp; Address</TableHead>
                      <TableHead>Description &amp; Notes</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      {canEdit ? (
                        <TableHead className="text-right">Actions</TableHead>
                      ) : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenseRows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={canEdit ? 4 : 3}
                          className="py-8 text-center text-sm text-muted-foreground"
                        >
                          No expenses recorded for {ctx.period.label}.
                        </TableCell>
                      </TableRow>
                    ) : (
                      expenseRows.map((row) => (
                        <TableRow key={`${row.sourceTable}:${row.id}`}>
                          <TableCell>
                            <div className="font-medium">
                              {row.unitLabel || "Whole Property"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {row.propertyName} · {formatDisplayDate(row.entryDate)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {row.title}
                              {row.kind === "tax" ? (
                                <Badge
                                  variant="outline"
                                  className="ml-1.5 font-mono text-[10px] uppercase"
                                >
                                  Tax
                                </Badge>
                              ) : null}
                            </div>
                            {row.notes ? (
                              <div className="text-xs text-muted-foreground">
                                {row.notes}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                            {formatMoneyFromGbp(row.amountMinorGbp)}
                          </TableCell>
                          {canEdit ? (
                            <TableCell className="text-right">
                              <div className="inline-flex items-center justify-end gap-2">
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
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
