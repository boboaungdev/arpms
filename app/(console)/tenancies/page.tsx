import Link from "next/link"
import { Users } from "lucide-react"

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
import { ConfirmDeleteDialog } from "@/features/arpms/components/confirm-delete-dialog"
import {
  EditTenancyDialog,
  MoveInTenantDialog,
} from "@/features/arpms/components/property-unit-dialogs"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { requireSession } from "@/features/auth/services/session.service"
import { canEditPortfolio } from "@/features/auth/types/auth.types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function TenanciesPage({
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

  const dataset = await getPortfolioDataset(ctx.taxYear.id)
  const unitIdSet = new Set(ctx.scope.unitIds)
  const unitMap = new Map(dataset.units.map((u) => [u.id, u]))
  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))

  const scopedTenancies = dataset.tenancies
    .filter((t) => unitIdSet.has(t.unitId))
    .sort((a, b) => {
      if (a.status === "ended" && b.status !== "ended") return 1
      if (a.status !== "ended" && b.status === "ended") return -1
      return b.startDate.localeCompare(a.startDate)
    })

  const activeTenancies = scopedTenancies.filter((t) => t.status !== "ended")
  const totalRentMonthlyMinor = activeTenancies.reduce(
    (s, t) =>
      s + (t.agreedPcmMinorGbp ?? Math.round((t.weeklyRentMinorGbp * 52) / 12)),
    0
  )
  const totalDepositsMinor = activeTenancies.reduce(
    (s, t) => s + t.depositMinorGbp,
    0
  )

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Tenants</h1>
          <p className="text-sm text-muted-foreground">
            Name, Flat &amp; Address, Rent, Deposit, and Notes.
          </p>
        </div>

        {canEdit ? (
          <MoveInTenantDialog
            properties={dataset.properties}
            units={dataset.units}
          />
        ) : null}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Active Tenants
            </div>
            <div className="font-mono text-xl font-semibold">
              {activeTenancies.length}
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Total Monthly Rent
            </div>
            <div className="font-mono text-xl font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(totalRentMonthlyMinor)}
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Total Deposits Held
            </div>
            <div className="font-mono text-xl font-semibold text-sky-600 tabular-nums dark:text-sky-400">
              {formatMoneyFromGbp(totalDepositsMinor)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tenant Directory */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="size-4" />
            Tenant Directory ({scopedTenancies.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile Cards (< md) */}
          <div className="divide-y divide-border md:hidden">
            {scopedTenancies.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No tenants yet. Click &ldquo;Move In Tenant&rdquo; to add one.
              </p>
            ) : (
              scopedTenancies.map((t) => {
                const unit = unitMap.get(t.unitId)
                const prop = unit ? propMap.get(unit.propertyId) : undefined
                const rentMinor =
                  t.agreedPcmMinorGbp ??
                  Math.round((t.weeklyRentMinorGbp * 52) / 12)
                return (
                  <div key={t.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                          <span>{t.displayName}</span>
                          <Badge
                            variant={
                              t.status === "ended" ? "secondary" : "outline"
                            }
                            className="text-[10px] capitalize"
                          >
                            {t.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {unit?.unitLabel ?? "—"} · {prop?.name ?? ""}
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-sm font-semibold">
                          Rent {formatMoneyFromGbp(rentMinor)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Dep {formatMoneyFromGbp(t.depositMinorGbp)}
                        </div>
                      </div>
                    </div>
                    {t.notes ? (
                      <p className="text-xs text-muted-foreground">{t.notes}</p>
                    ) : null}
                    {canEdit ? (
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <EditTenancyDialog tenancy={t} />
                        <ConfirmDeleteDialog
                          entityType="tenancy"
                          entityId={t.id}
                          title={`Delete tenant "${t.displayName}"?`}
                          description="Removes this tenancy record."
                        />
                      </div>
                    ) : null}
                  </div>
                )
              })
            )}
          </div>

          {/* Desktop / 720p Slim Table (md+) */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Flat &amp; Address</TableHead>
                  <TableHead className="text-right">
                    Rent &amp; Deposit
                  </TableHead>
                  <TableHead>Notes</TableHead>
                  {canEdit ? (
                    <TableHead className="text-right">Actions</TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {scopedTenancies.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={canEdit ? 5 : 4}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      No tenants yet. Click &ldquo;Move In Tenant&rdquo; to add
                      one.
                    </TableCell>
                  </TableRow>
                ) : (
                  scopedTenancies.map((t) => {
                    const unit = unitMap.get(t.unitId)
                    const prop = unit ? propMap.get(unit.propertyId) : undefined
                    const rentMinor =
                      t.agreedPcmMinorGbp ??
                      Math.round((t.weeklyRentMinorGbp * 52) / 12)
                    return (
                      <TableRow key={t.id}>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-1.5 font-medium">
                            <span>{t.displayName}</span>
                            <Badge
                              variant={
                                t.status === "ended"
                                  ? "secondary"
                                  : t.status === "notice_given"
                                    ? "outline"
                                    : "default"
                              }
                              className="text-[10px] capitalize"
                            >
                              {t.status.replace("_", " ")}
                            </Badge>
                          </div>
                          <div className="font-mono text-xs text-muted-foreground">
                            From {formatDisplayDate(t.startDate)}
                            {t.endDate
                              ? ` → ${formatDisplayDate(t.endDate)}`
                              : ""}
                          </div>
                        </TableCell>
                        <TableCell>
                          {unit ? (
                            <Link
                              href={buildConsoleHref(
                                `/units/${unit.id}`,
                                currentQuery
                              )}
                              className="font-medium hover:underline"
                            >
                              {unit.unitLabel}
                            </Link>
                          ) : (
                            "—"
                          )}
                          <div className="text-xs text-muted-foreground">
                            {prop?.name ?? ""}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          <div className="font-semibold">
                            {formatMoneyFromGbp(rentMinor)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Dep: {formatMoneyFromGbp(t.depositMinorGbp)}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs text-xs text-muted-foreground">
                          {t.notes || "—"}
                        </TableCell>
                        {canEdit ? (
                          <TableCell className="text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <EditTenancyDialog tenancy={t} />
                              <ConfirmDeleteDialog
                                entityType="tenancy"
                                entityId={t.id}
                                title={`Delete tenant "${t.displayName}"?`}
                                description="Removes this tenancy record."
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
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
