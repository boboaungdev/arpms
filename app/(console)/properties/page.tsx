import Link from "next/link"
import { ArrowRight, Building2, Store } from "lucide-react"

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
import {
  AddPropertyDialog,
  AddUnitDialog,
  EditTenancyDialog,
  MoveInTenantDialog,
} from "@/features/arpms/components/property-unit-dialogs"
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

export default async function PropertiesPage({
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
            Properties, Units &amp; Master Directory
          </h1>
          <p className="text-xs text-muted-foreground">
            Replaces the legacy E4/E6/E8/E9 directory sheet. Manage properties, flats
            &amp; shops, move-ins, co-tenants, and weekly rent rates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AddPropertyDialog />
          <AddUnitDialog
            properties={dataset.properties}
            activeCurrency={ctx.currency}
          />
          <MoveInTenantDialog
            units={dataset.units}
            activeCurrency={ctx.currency}
            fxRates={ctx.fxRates}
          />
        </div>
      </div>

      {/* Master Directory Table */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center justify-between text-sm">
            <span>
              All Rental Units ({overview.unitSnapshots.length}) —{" "}
              {ctx.taxYear.label}
            </span>
            <span className="font-mono text-xs font-normal text-muted-foreground">
              {overview.totals.occupiedUnitCount} Occupied ·{" "}
              {overview.totals.vacantUnitCount} Vacant
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Address &amp; Unit</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Current Tenant</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Weekly Rent</TableHead>
                <TableHead className="text-right">Collected</TableHead>
                <TableHead className="text-right">Tenancy Bal.</TableHead>
                <TableHead className="text-right">Void Loss</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {overview.unitSnapshots.map((snap) => {
                const isCredit = snap.activeBalanceMinorGbp > 0
                const isArrears = snap.activeBalanceMinorGbp < 0
                return (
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
                      {snap.unit.notes ? (
                        <div className="max-w-xs truncate text-[11px] text-muted-foreground">
                          {snap.unit.notes}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                        {snap.unit.unitType === "shop" ? (
                          <Store className="size-3" />
                        ) : (
                          <Building2 className="size-3" />
                        )}
                        {snap.unit.unitType === "shop" ? "Shop" : "Flat"}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">
                      {snap.activeTenancy ? (
                        <div>
                          <div className="font-medium">
                            {snap.currentTenantDisplay}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            Since {formatDisplayDate(snap.activeTenancy.startDate)}
                            {snap.activeTenancy.depositMinorGbp > 0
                              ? ` · Bond ${formatMoneyFromGbp(
                                  snap.activeTenancy.depositMinorGbp,
                                  ctx.currency,
                                  ctx.fxRates
                                )}`
                              : ""}
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-amber-600 dark:text-amber-400">
                          Empty
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {snap.occupancyStatus === "occupied" ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/40 text-[10px] text-emerald-700 dark:text-emerald-400"
                        >
                          Occupied
                        </Badge>
                      ) : snap.occupancyStatus === "notice_given" ? (
                        <Badge
                          variant="outline"
                          className="border-sky-500/40 text-[10px] text-sky-700 dark:text-sky-400"
                        >
                          Notice{" "}
                          {snap.activeTenancy?.noticeLeaveDate
                            ? snap.activeTenancy.noticeLeaveDate
                            : ""}
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="text-[10px] text-amber-700 dark:text-amber-300"
                        >
                          Vacant
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatMoneyFromGbp(
                        snap.unit.weeklyRentMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                      {formatMoneyFromGbp(
                        snap.collectedMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-xs font-semibold tabular-nums ${
                        isArrears
                          ? "text-rose-600 dark:text-rose-400"
                          : isCredit
                            ? "text-sky-600 dark:text-sky-400"
                            : "text-muted-foreground"
                      }`}
                    >
                      {snap.activeTenancy
                        ? formatMoneyFromGbp(
                            snap.activeBalanceMinorGbp,
                            ctx.currency,
                            ctx.fxRates,
                            { signed: true }
                          )
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                      {snap.voidLossMinorGbp > 0
                        ? formatMoneyFromGbp(
                            snap.voidLossMinorGbp,
                            ctx.currency,
                            ctx.fxRates
                          )
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <RecordPaymentDialog
                          taxYearId={ctx.taxYear.id}
                          units={dataset.units}
                          tenancies={dataset.tenancies}
                          activeCurrency={ctx.currency}
                          fxRates={ctx.fxRates}
                          defaultUnitId={snap.unit.id}
                          trigger={
                            <Button size="xs" variant="outline">
                              Pay
                            </Button>
                          }
                        />
                        {snap.activeTenancy ? (
                          <EditTenancyDialog
                            tenancy={snap.activeTenancy}
                            activeCurrency={ctx.currency}
                            fxRates={ctx.fxRates}
                          />
                        ) : (
                          <MoveInTenantDialog
                            units={dataset.units}
                            defaultUnitId={snap.unit.id}
                            activeCurrency={ctx.currency}
                            fxRates={ctx.fxRates}
                            trigger={
                              <Button size="xs" variant="secondary">
                                Move In
                              </Button>
                            }
                          />
                        )}
                        <Button
                          size="xs"
                          variant="ghost"
                          render={
                            <Link
                              href={buildConsoleHref(
                                `/units/${snap.unit.id}`,
                                currentQuery
                              )}
                            />
                          }
                        >
                          52-Wk
                          <ArrowRight className="size-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
