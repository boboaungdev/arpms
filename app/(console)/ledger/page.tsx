import Link from "next/link"
import { CalendarCheck, Download, FileSpreadsheet, Receipt } from "lucide-react"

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
import { BusinessCashbookTable } from "@/features/arpms/components/business-cashbook-table"
import { BusinessPnlKpiStrip } from "@/features/arpms/components/business-pnl-overview"
import { FinancialEntryDialog } from "@/features/arpms/components/financial-entry-dialog"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { buildBusinessPnlSummary } from "@/features/arpms/services/pnl.service"
import { buildMonthlyReport } from "@/features/arpms/services/reports.service"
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

  const [dataset, pnl, monthlyRoll] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    buildBusinessPnlSummary({
      taxYear: ctx.taxYear,
      period: ctx.period,
      scope: ctx.scope,
    }),
    buildMonthlyReport(ctx.taxYear, ctx.month, ctx.scope.unitIds),
  ])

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

  const defaultTab = pickParam(sp.tab) === "monthly" ? "monthly" : "cashbook"

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              Income, Expenses &amp; Tax Cashbook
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
            {ctx.scope.scopeLabel} ·{" "}
            {ctx.period.mode === "all"
              ? "All Recorded Dates"
              : `${formatDisplayDate(ctx.period.startDate)} → ${formatDisplayDate(ctx.period.endDate)}`}{" "}
            · Add, edit, or delete past and current income, expenses, and tax
            entries with reference numbers (Ref) and notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <>
              <FinancialEntryDialog
                properties={dataset.properties}
                units={dataset.units}
                defaultKind="income"
                triggerLabel="Add Income"
                triggerVariant="default"
              />
              <FinancialEntryDialog
                properties={dataset.properties}
                units={dataset.units}
                defaultKind="expense"
                triggerLabel="Add Expense"
                triggerVariant="outline"
              />
              <FinancialEntryDialog
                properties={dataset.properties}
                units={dataset.units}
                defaultKind="tax"
                triggerLabel="Add Tax"
                triggerVariant="outline"
              />
            </>
          ) : null}
          {canPrint ? (
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={
                <a
                  href={buildConsoleHref("/api/export/cashbook", currentQuery)}
                  download
                />
              }
            >
              <Download className="size-3.5" />
              Export CSV / Excel
            </Button>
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

      <BusinessPnlKpiStrip pnl={pnl} />

      <Tabs defaultValue={defaultTab}>
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="cashbook" className="gap-1.5">
            <Receipt className="size-3.5" />
            Business Cashbook ({pnl.transactions.length})
          </TabsTrigger>
          <TabsTrigger value="monthly" className="gap-1.5">
            <CalendarCheck className="size-3.5" />
            Monthly Rent Roll ({monthlyRoll.monthLabel})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cashbook" className="pt-2">
          <BusinessCashbookTable
            rows={pnl.transactions}
            properties={dataset.properties}
            units={dataset.units}
            tenancies={dataset.tenancies}
            canEdit={canEdit}
          />
        </TabsContent>

        <TabsContent value="monthly" className="space-y-4 pt-2">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
              <div>
                <CardTitle className="text-sm">
                  Monthly Unit Rent Roll — {monthlyRoll.monthLabel}
                </CardTitle>
                <CardDescription className="text-xs">
                  Monthly Rent (PCM) expected vs collected rent across units
                </CardDescription>
              </div>
              {canEdit ? (
                <RecordPaymentDialog
                  taxYearId={ctx.taxYear.id}
                  properties={dataset.properties}
                  units={dataset.units}
                  tenancies={dataset.tenancies}
                />
              ) : null}
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Property / Unit</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead className="text-right">
                      Monthly Rent (PCM)
                    </TableHead>
                    <TableHead className="text-right">Collected</TableHead>
                    <TableHead className="text-right">Rent Balance</TableHead>
                    {canEdit ? (
                      <TableHead className="text-right">Action</TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthlyRoll.rows.map((r) => (
                    <TableRow key={r.unit.id}>
                      <TableCell>
                        <Link
                          href={buildConsoleHref(
                            `/units/${r.unit.id}`,
                            currentQuery
                          )}
                          className="text-xs font-medium hover:underline"
                        >
                          {r.unit.displayName}
                        </Link>
                        <div className="text-[10px] text-muted-foreground">
                          {r.property.name}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {r.isVacantInMonth ? (
                          <Badge
                            variant="secondary"
                            className="font-mono text-[10px]"
                          >
                            Vacant (Void)
                          </Badge>
                        ) : (
                          r.tenantDisplay
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatMoneyFromGbp(
                          r.occupiedExpectedMinorGbp > 0
                            ? r.occupiedExpectedMinorGbp
                            : Math.round((r.weeklyRentMinorGbp * 52) / 12)
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                        {formatMoneyFromGbp(r.collectedMinorGbp)}
                      </TableCell>
                      <TableCell
                        className={`text-right font-mono text-xs tabular-nums ${
                          r.rentDiffMinorGbp < 0
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {formatMoneyFromGbp(r.rentDiffMinorGbp, {
                          signed: true,
                        })}
                      </TableCell>
                      {canEdit ? (
                        <TableCell className="text-right">
                          <RecordPaymentDialog
                            taxYearId={ctx.taxYear.id}
                            properties={dataset.properties}
                            units={dataset.units}
                            tenancies={dataset.tenancies}
                            defaultUnitId={r.unit.id}
                            trigger={
                              <Button size="xs" variant="outline">
                                Record Rent
                              </Button>
                            }
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
