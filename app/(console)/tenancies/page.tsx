import Link from "next/link"
import { ShieldCheck, Users } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  EditTenancyDialog,
  MoveInTenantDialog,
} from "@/features/arpms/components/property-unit-dialogs"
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

export default async function TenanciesPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveArpmsContext(sp)

  const [dataset, overview] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    buildPortfolioOverview({
      taxYear: ctx.taxYear,
      scope: ctx.scope,
      currency: ctx.currency,
      fxRates: ctx.fxRates,
    }),
  ])

  const allTenancyRows = overview.unitSnapshots.flatMap((snap) =>
    snap.tenancySummaries.map((ts) => ({ snap, ts }))
  )

  const totalDepositsMinor = allTenancyRows
    .filter((r) => r.ts.tenancy.status !== "ended")
    .reduce((s, r) => s + r.ts.tenancy.depositMinorGbp, 0)

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Tenants, Leases &amp; Deposits / Bonds
          </h1>
          <p className="text-xs text-muted-foreground">
            Track co-tenants, move-in/move-out dates, opening balances, payment
            cadences, and protected deposits/bonds without resetting balances on edits.
          </p>
        </div>

        <MoveInTenantDialog
          units={dataset.units}
          activeCurrency={ctx.currency}
          fxRates={ctx.fxRates}
        />
      </div>

      {/* Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active / Notice Tenancies
            </div>
            <div className="font-mono text-xl font-semibold">
              {
                allTenancyRows.filter(
                  (r) => r.ts.tenancy.status !== "ended"
                ).length
              }
            </div>
            <div className="text-[11px] text-muted-foreground">
              {
                allTenancyRows.filter(
                  (r) => r.ts.tenancy.status === "ended"
                ).length
              }{" "}
              historical ended tenancies preserved
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active Deposits / Bonds Held
            </div>
            <div className="font-mono text-xl font-semibold text-sky-600 tabular-nums dark:text-sky-400">
              {formatMoneyFromGbp(
                totalDepositsMinor,
                ctx.currency,
                ctx.fxRates
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Extracted from legacy unit notes into structured records
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Agency Held Funds / Claims
            </div>
            <div className="font-mono text-xl font-semibold tabular-nums">
              {formatMoneyFromGbp(
                overview.totals.heldClaimsMinorGbp,
                ctx.currency,
                ctx.fxRates
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Includes Move Holmes door claim (£260.00)
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Users className="size-4" />
            All Tenancies ({allTenancyRows.length}) — {ctx.taxYear.label}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Tenant(s)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead className="text-right">Weekly / Cadence</TableHead>
                <TableHead className="text-right">Opening Bal.</TableHead>
                <TableHead className="text-right">Closing Bal.</TableHead>
                <TableHead className="text-right">Bond / Deposit</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allTenancyRows.map(({ snap, ts }) => (
                <TableRow
                  key={ts.tenancy.id}
                  className={
                    ts.tenancy.status === "ended" ? "opacity-75" : undefined
                  }
                >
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
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{ts.tenancy.displayName}</div>
                    <div className="max-w-xs truncate text-[11px] text-muted-foreground">
                      {ts.tenancy.notes || ts.tenancy.paymentSource.replace("_", " ")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        ts.tenancy.status === "ended"
                          ? "secondary"
                          : ts.tenancy.status === "notice_given"
                            ? "destructive"
                            : "outline"
                      }
                      className="text-[10px]"
                    >
                      {ts.tenancy.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    <div>{formatDisplayDate(ts.tenancy.startDate)}</div>
                    {ts.tenancy.endDate ? (
                      <div>→ {formatDisplayDate(ts.tenancy.endDate)}</div>
                    ) : ts.tenancy.noticeLeaveDate ? (
                      <div className="text-sky-600 dark:text-sky-400">
                        Notice {formatDisplayDate(ts.tenancy.noticeLeaveDate)}
                      </div>
                    ) : (
                      <div>→ Active</div>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    <div>
                      {formatMoneyFromGbp(
                        ts.tenancy.weeklyRentMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}
                      /wk
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {ts.tenancy.billingCadence.replace("_", " ")}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatMoneyFromGbp(
                      ts.openingBalanceMinorGbp,
                      ctx.currency,
                      ctx.fxRates,
                      { signed: true }
                    )}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs font-semibold tabular-nums ${
                      ts.closingBalanceMinorGbp < 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-sky-600 dark:text-sky-400"
                    }`}
                  >
                    {formatMoneyFromGbp(
                      ts.closingBalanceMinorGbp,
                      ctx.currency,
                      ctx.fxRates,
                      { signed: true }
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {ts.tenancy.depositMinorGbp > 0 ? (
                      <div className="inline-flex items-center gap-1">
                        <ShieldCheck className="size-3 text-emerald-600" />
                        <span>
                          {formatMoneyFromGbp(
                            ts.tenancy.depositMinorGbp,
                            ctx.currency,
                            ctx.fxRates
                          )}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <EditTenancyDialog
                      tenancy={ts.tenancy}
                      activeCurrency={ctx.currency}
                      fxRates={ctx.fxRates}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
