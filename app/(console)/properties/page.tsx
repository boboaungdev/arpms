import Link from "next/link"
import { Building2, Store } from "lucide-react"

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
  AddPropertyDialog,
  AddUnitDialog,
  EditPropertyDialog,
  EditUnitDialog,
  MoveInTenantDialog,
} from "@/features/arpms/components/property-unit-dialogs"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { listComplianceViews } from "@/features/arpms/services/compliance.service"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { requireSession } from "@/features/auth/services/session.service"
import { canEditPortfolio } from "@/features/auth/types/auth.types"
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

  const [dataset, compliance] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    listComplianceViews(ctx.taxYear, ctx.scope.unitIds),
  ])

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  const unitsByProperty = new Map<string, typeof dataset.units>()
  for (const unit of dataset.units) {
    const arr = unitsByProperty.get(unit.propertyId) ?? []
    arr.push(unit)
    unitsByProperty.set(unit.propertyId, arr)
  }

  const propById = new Map(dataset.properties.map((p) => [p.id, p]))
  const activeTenantByUnit = new Map<string, string>()
  for (const t of dataset.tenancies) {
    if (t.status !== "ended") {
      activeTenantByUnit.set(t.unitId, t.displayName)
    }
  }

  const propCertCountByProp = new Map<string, number>()
  for (const c of compliance) {
    if (!c.record.unitId) {
      propCertCountByProp.set(
        c.property.id,
        (propCertCountByProp.get(c.property.id) ?? 0) + 1
      )
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Properties &amp; Flats
          </h1>
          <p className="text-xs text-muted-foreground">
            Address, Flats (1, 2, 3...), Mortgage (Lender, Amount, Term), and
            Property Certificates.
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

      {/* Properties Table */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center justify-between text-sm">
            <span>Properties ({dataset.properties.length})</span>
            <span className="font-mono text-xs font-normal text-muted-foreground">
              {dataset.units.length} Flats / Units
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Address</TableHead>
                <TableHead>Flats</TableHead>
                <TableHead>Mortgage Lender</TableHead>
                <TableHead className="text-right">Mortgage Amount</TableHead>
                <TableHead>Term</TableHead>
                <TableHead className="text-center">Property Certs</TableHead>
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
                    className="py-8 text-center text-xs text-muted-foreground"
                  >
                    No properties yet. Click &ldquo;Add Property&rdquo; to start.
                  </TableCell>
                </TableRow>
              ) : (
                dataset.properties.map((p) => {
                  const propUnits = unitsByProperty.get(p.id) ?? []
                  const certCount = propCertCountByProp.get(p.id) ?? 0
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="text-xs font-medium">{p.name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {p.street}, {p.city} {p.postcode}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {propUnits.length === 0 ? (
                            <span className="text-[11px] text-muted-foreground">
                              No flats
                            </span>
                          ) : (
                            propUnits.map((u) => (
                              <Link
                                key={u.id}
                                href={buildConsoleHref(
                                  `/units/${u.id}`,
                                  currentQuery
                                )}
                              >
                                <Badge
                                  variant="outline"
                                  className="font-mono text-[10px] hover:bg-muted"
                                >
                                  {u.unitLabel}
                                </Badge>
                              </Link>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {p.mortgageLender || "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {p.mortgageAmountMinorGbp
                          ? formatMoneyFromGbp(p.mortgageAmountMinorGbp)
                          : "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {p.mortgageTerm || "—"}
                      </TableCell>
                      <TableCell className="text-center">
                        <Link
                          href={buildConsoleHref("/compliance", {
                            ...currentQuery,
                            scope: `property:${p.id}`,
                          })}
                        >
                          <Badge variant="secondary" className="font-mono text-[10px]">
                            {certCount} cert{certCount === 1 ? "" : "s"}
                          </Badge>
                        </Link>
                      </TableCell>
                      {canEdit ? (
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <EditPropertyDialog property={p} />
                            <ConfirmDeleteDialog
                              entityType="property"
                              entityId={p.id}
                              title={`Delete property "${p.name}"?`}
                              description="Deletes this property and all flats, tenancies, and records under it."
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

      {/* Flats / Units Table */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center justify-between text-sm">
            <span>Flats &amp; Units ({dataset.units.length})</span>
            <span className="font-mono text-xs font-normal text-muted-foreground">
              Click a flat to view details
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Flat / Unit</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead className="text-right">Rent (PCM)</TableHead>
                <TableHead>Notes</TableHead>
                {canEdit ? (
                  <TableHead className="text-right">Actions</TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.units.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={canEdit ? 6 : 5}
                    className="py-8 text-center text-xs text-muted-foreground"
                  >
                    No flats added yet.
                  </TableCell>
                </TableRow>
              ) : (
                dataset.units.map((u) => {
                  const prop = propById.get(u.propertyId)
                  const tenantName = activeTenantByUnit.get(u.id)
                  const monthlyMinor = Math.round(
                    (u.weeklyRentMinorGbp * 52) / 12
                  )
                  return (
                    <TableRow key={u.id}>
                      <TableCell>
                        <Link
                          href={buildConsoleHref(`/units/${u.id}`, currentQuery)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
                        >
                          {u.unitType === "shop" ? (
                            <Store className="size-3.5 text-muted-foreground" />
                          ) : (
                            <Building2 className="size-3.5 text-muted-foreground" />
                          )}
                          {u.unitLabel}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {prop?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-xs">
                        {tenantName ? (
                          <span className="font-medium">{tenantName}</span>
                        ) : (
                          <span className="text-muted-foreground">Vacant</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatMoneyFromGbp(monthlyMinor)}
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                        {u.notes || "—"}
                      </TableCell>
                      {canEdit ? (
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <EditUnitDialog
                              properties={dataset.properties}
                              unit={u}
                            />
                            <ConfirmDeleteDialog
                              entityType="unit"
                              entityId={u.id}
                              title={`Delete flat "${u.displayName}"?`}
                              description="Deletes this flat and its tenancies and payments."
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
    </div>
  )
}
