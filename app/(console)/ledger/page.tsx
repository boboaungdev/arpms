import Link from "next/link"
import { CalendarCheck, FileSpreadsheet } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AutomationPanel } from "@/features/arpms/components/automation-panel"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import { DeletePaymentButton } from "@/features/arpms/components/unit-statement-actions"
import { WeeklyMatrixGrid } from "@/features/arpms/components/weekly-matrix-grid"
import { getPortfolioDataset } from "@/features/arpms/repositories"
import {
  buildPortfolioOverview,
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services"
import { requireSession } from "@/features/auth/services"
import { canEditPortfolio } from "@/features/auth/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function WeeklyLedgerPage({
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

  const [dataset, overview] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    buildPortfolioOverview({
      taxYear: ctx.taxYear,
      scope: ctx.scope,
    }),
  ])

  const scopedUnitIds = new Set(ctx.scope.unitIds)
  const unitMap = new Map(dataset.units.map((u) => [u.id, u]))
  const tenancyMap = new Map(dataset.tenancies.map((t) => [t.id, t]))
  const allPayments = dataset.rentPayments
    .filter((p) => scopedUnitIds.has(p.unitId))
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              Weekly Rent Matrix &amp; Payment Ledger
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {ctx.taxYear.label}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {ctx.scope.scopeLabel} · Thursday W.COMM billing matrix across all units
            plus chronological receipt log.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <RecordPaymentDialog
              taxYearId={ctx.taxYear.id}
              units={dataset.units}
              tenancies={dataset.tenancies}
            />
          ) : null}
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template: "year_end",
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            Year-End Summary
          </Button>
        </div>
      </div>

      {canEdit ? (
        <AutomationPanel
          taxYear={overview.taxYear}
          taxYears={overview.taxYears}
          automationRule={overview.automationRule}
          maxWeeksGenerated={overview.totals.maxWeeksGenerated}
          unitsBehindWeek52={overview.totals.unitsBehindWeek52}
        />
      ) : null}

      <Tabs defaultValue={pickParam(sp.tab) === "payments" ? "payments" : "matrix"}>
        <TabsList>
          <TabsTrigger value="matrix">
            <CalendarCheck className="size-3.5" />
            52-Week Portfolio Matrix ({overview.unitSnapshots.length} units)
          </TabsTrigger>
          <TabsTrigger value="payments">
            Payment Receipts ({allPayments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="matrix" className="pt-2">
          <WeeklyMatrixGrid
            taxYear={ctx.taxYear}
            snapshots={overview.unitSnapshots}
          />
        </TabsContent>

        <TabsContent value="payments" className="pt-2">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-sm">
                Chronological Rent Receipts ({allPayments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date Paid</TableHead>
                    <TableHead>W.COMM</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Method / Source</TableHead>
                    <TableHead>Ref / Notes</TableHead>
                    <TableHead>Logged By</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    {canEdit ? (
                      <TableHead className="text-right">Remove</TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allPayments.map((p) => {
                    const unit = unitMap.get(p.unitId)
                    const tenancy = p.tenancyId
                      ? tenancyMap.get(p.tenancyId)
                      : undefined
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">
                          {formatDisplayDate(p.paymentDate)}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {p.weekCommencing}
                        </TableCell>
                        <TableCell className="font-medium">
                          <Link
                            href={buildConsoleHref(
                              `/units/${p.unitId}`,
                              currentQuery
                            )}
                            className="hover:underline"
                          >
                            {unit?.displayName ?? p.unitId}
                          </Link>
                        </TableCell>
                        <TableCell className="text-xs">
                          {tenancy?.displayName ?? "—"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.paymentMethod.replace("_", " ")} ·{" "}
                          {p.payerType.replace("_", " ")}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                          {p.referenceNo} {p.notes ? `· ${p.notes}` : ""}
                        </TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">
                          {p.createdBy ?? "system"}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                          +{formatMoneyFromGbp(p.amountMinorGbp)}
                        </TableCell>
                        {canEdit ? (
                          <TableCell className="text-right">
                            <DeletePaymentButton
                              paymentId={p.id}
                              label="Delete"
                            />
                          </TableCell>
                        ) : null}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
