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
import { ConfirmDeleteDialog } from "@/features/arpms/components/confirm-delete-dialog"
import {
  AddPropertyDialog,
  AddUnitDialog,
  EditPropertyDialog,
  EditTenancyDialog,
  EditUnitDialog,
  MoveInTenantDialog,
} from "@/features/arpms/components/property-unit-dialogs"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { buildPortfolioOverview } from "@/features/arpms/services/portfolio.service"
import { requireSession } from "@/features/auth/services/session.service"
import { canEditPortfolio } from "@/features/auth/types/auth.types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function PropertiesPage({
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

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  const unitCountByProperty = new Map<string, number>()
  for (const unit of dataset.units) {
    unitCountByProperty.set(
      unit.propertyId,
      (unitCountByProperty.get(unit.propertyId) ?? 0) + 1
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Properties, Units &amp; Master Directory
          </h1>
          <p className="text-xs text-muted-foreground">
            Manage properties, flats &amp; shops, move-ins, co-tenants, and
            weekly rent rates in PostgreSQL.
          </p>
        </div>

        {canEdit ? (
          <div className="flex flex-wrap items-center gap-2">
            <AddPropertyDialog />
            <AddUnitDialog properties={dataset.properties} />
            <MoveInTenantDialog
              properties={dataset.properties}
              units={dataset.units}
            />
          </div>
        ) : null}
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center justify-between text-sm">
            <span>Properties ({dataset.properties.length})</span>
            <span className="font-mono text-xs font-normal text-muted-foreground">
              {dataset.units.length} Total Units
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Property Name</TableHead>
                <TableHead>Street Address</TableHead>
                <TableHead>City &amp; Postcode</TableHead>
                <TableHead className="text-center">Units</TableHead>
                <TableHead>Logged By</TableHead>
                {canEdit ? (
                  <TableHead className="text-right">Actions</TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.properties.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={canEdit ? 7 : 6}
                    className="py-6 text-center text-xs text-muted-foreground"
                  >
                    No properties added yet.
                  </TableCell>
                </TableRow>
              ) : (
                dataset.properties.map((prop) => {
                  const unitCount = unitCountByProperty.get(prop.id) ?? 0
                  const propActor = prop.updatedBy || prop.createdBy || "system"
                  return (
                    <TableRow key={prop.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {prop.code}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={buildConsoleHref("/", currentQuery, {
                            scope: `property:${prop.id}`,
                          })}
                          className="font-medium hover:underline"
                        >
                          {prop.name}
                        </Link>
                        {prop.notes ? (
                          <div className="max-w-xs truncate text-[11px] text-muted-foreground">
                            {prop.notes}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {prop.street}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {prop.city} · {prop.postcode}
                      </TableCell>
                      <TableCell className="text-center font-mono text-xs">
                        {unitCount}
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-muted-foreground">
                        {propActor}
                      </TableCell>
                      {canEdit ? (
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <EditPropertyDialog property={prop} />
                            <ConfirmDeleteDialog
                              entityType="property"
                              entityId={prop.id}
                              title={`Delete ${prop.name}?`}
                              description={`This permanently deletes "${prop.name}" (${unitCount} unit${unitCount === 1 ? "" : "s"}) and all linked tenancies, charges, and payment logs.`}
                              confirmLabel="Delete Property"
                            />
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
                <TableHead className="text-right">Monthly Rent (PCM)</TableHead>
                <TableHead className="text-right">Collected</TableHead>
                <TableHead className="text-right">Tenant Balance</TableHead>
                <TableHead className="text-right">Vacancy Loss (Void)</TableHead>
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
                                  snap.activeTenancy.depositMinorGbp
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
                        snap.activeTenancy?.agreedPcmMinorGbp ??
                          Math.round((snap.unit.weeklyRentMinorGbp * 52) / 12)
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                      {formatMoneyFromGbp(snap.collectedMinorGbp)}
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
                        ? formatMoneyFromGbp(snap.activeBalanceMinorGbp, {
                            signed: true,
                          })
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                      {snap.voidLossMinorGbp > 0
                        ? formatMoneyFromGbp(snap.voidLossMinorGbp)
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {canEdit ? (
                          <>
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
                            {snap.activeTenancy ? (
                              <EditTenancyDialog tenancy={snap.activeTenancy} />
                            ) : (
                              <MoveInTenantDialog
                                properties={dataset.properties}
                                units={dataset.units}
                                defaultUnitId={snap.unit.id}
                                trigger={
                                  <Button size="xs" variant="secondary">
                                    Move In
                                  </Button>
                                }
                              />
                            )}
                            <EditUnitDialog
                              properties={dataset.properties}
                              unit={snap.unit}
                            />
                            <ConfirmDeleteDialog
                              entityType="unit"
                              entityId={snap.unit.id}
                              title={`Delete ${snap.unit.displayName}?`}
                              description={`This permanently removes "${snap.unit.displayName}" and all linked tenancies, weekly charges, and payment records.`}
                              confirmLabel="Delete Unit"
                            />
                          </>
                        ) : null}
                        <Button
                          size="xs"
                          variant="ghost"
                          nativeButton={false}
                          render={
                            <Link
                              href={buildConsoleHref(
                                `/units/${snap.unit.id}`,
                                currentQuery
                              )}
                            />
                          }
                        >
                          Open Unit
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
