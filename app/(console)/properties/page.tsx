import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { Badge } from "@/components/ui/badge"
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
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { requireSession } from "@/features/auth/services/session.service"
import { formatMoneyFromGbp } from "@/lib/format/money"

export default async function SetupPropertiesPage() {
  const [, dataset] = await Promise.all([
    requireSession(),
    getPortfolioDataset(),
  ])

  const propById = new Map(dataset.properties.map((p) => [p.id, p]))
  const unitsByProperty = new Map<string, typeof dataset.units>()
  for (const unit of dataset.units) {
    const arr = unitsByProperty.get(unit.propertyId) ?? []
    arr.push(unit)
    unitsByProperty.set(unit.propertyId, arr)
  }

  const activeTenancyByUnit = new Map<
    string,
    (typeof dataset.tenancies)[number]
  >()
  for (const t of dataset.tenancies) {
    if (t.status !== "ended") {
      activeTenancyByUnit.set(t.unitId, t)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-100"
          >
            <ArrowLeft className="size-4" />
            BACK TO HOME
          </Link>
          <h1 className="text-xl font-bold text-slate-900">
            SETUP PROPERTIES &amp; FLATS
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AddPropertyDialog />
          <AddUnitDialog properties={dataset.properties} />
          <MoveInTenantDialog
            properties={dataset.properties}
            units={dataset.units}
          />
        </div>
      </div>

      {/* Properties Table */}
      <div className="border-2 border-slate-300 bg-white">
        <div className="border-b-2 border-slate-300 bg-slate-100 px-4 py-3 text-base font-bold text-slate-900">
          PROPERTIES ({dataset.properties.length})
        </div>

        <div className="divide-y divide-slate-200 md:hidden">
          {dataset.properties.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No properties yet. Click &ldquo;Add Property&rdquo; to create one.
            </p>
          ) : (
            dataset.properties.map((p) => {
              const propUnits = unitsByProperty.get(p.id) ?? []
              return (
                <div key={p.id} className="space-y-2 p-4">
                  <div className="text-base font-bold text-slate-900">
                    {p.name}
                  </div>
                  <div className="text-sm text-slate-600">
                    {p.street}, {p.city} {p.postcode}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {propUnits.map((u) => (
                      <Badge key={u.id} variant="outline" className="font-mono">
                        {u.unitLabel}
                      </Badge>
                    ))}
                  </div>
                  {p.notes ? (
                    <div className="text-xs text-slate-500">
                      Notes: {p.notes}
                    </div>
                  ) : null}
                  <div className="flex justify-end gap-2 pt-1">
                    <EditPropertyDialog property={p} />
                    <ConfirmDeleteDialog
                      entityType="property"
                      entityId={p.id}
                      title={`Delete property "${p.name}"?`}
                      description="Deletes this property and all flats under it."
                    />
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Address</TableHead>
                <TableHead>Flats</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.properties.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-8 text-center text-base text-slate-500"
                  >
                    No properties yet. Click &ldquo;Add Property&rdquo; to
                    create one.
                  </TableCell>
                </TableRow>
              ) : (
                dataset.properties.map((p) => {
                  const propUnits = unitsByProperty.get(p.id) ?? []
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="text-sm font-bold text-slate-900">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-600">
                          {p.street}, {p.city} {p.postcode}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {propUnits.length === 0 ? (
                            <span className="text-xs text-slate-500">
                              No flats
                            </span>
                          ) : (
                            propUnits.map((u) => (
                              <Badge
                                key={u.id}
                                variant="outline"
                                className="font-mono text-xs"
                              >
                                {u.unitLabel}
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {p.notes || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <EditPropertyDialog property={p} />
                          <ConfirmDeleteDialog
                            entityType="property"
                            entityId={p.id}
                            title={`Delete property "${p.name}"?`}
                            description="Deletes this property and all flats under it."
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Flats & Tenants Table */}
      <div className="border-2 border-slate-300 bg-white">
        <div className="border-b-2 border-slate-300 bg-slate-100 px-4 py-3 text-base font-bold text-slate-900">
          FLATS &amp; TENANTS ({dataset.units.length})
        </div>

        <div className="divide-y divide-slate-200 md:hidden">
          {dataset.units.map((u) => {
            const prop = propById.get(u.propertyId)
            const tenancy = activeTenancyByUnit.get(u.id)
            const monthlyMinor = Math.round((u.weeklyRentMinorGbp * 52) / 12)
            return (
              <div key={u.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-bold text-slate-900">
                      {u.unitLabel} — {prop?.name ?? ""}
                    </div>
                    <div className="text-sm text-slate-600">
                      Tenant: {tenancy?.displayName ?? "Empty"}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold">
                    {formatMoneyFromGbp(monthlyMinor)}
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {tenancy ? (
                    <EditTenancyDialog tenancy={tenancy} />
                  ) : null}
                  <EditUnitDialog properties={dataset.properties} unit={u} />
                  <ConfirmDeleteDialog
                    entityType="unit"
                    entityId={u.id}
                    title={`Delete flat "${u.displayName}"?`}
                    description="Deletes this flat and its records."
                  />
                </div>
              </div>
            )
          })}
        </div>

        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Flat</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead className="text-right">Monthly Rent</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.units.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-base text-slate-500"
                  >
                    No flats yet. Click &ldquo;Add Unit&rdquo; to add a flat.
                  </TableCell>
                </TableRow>
              ) : (
                dataset.units.map((u) => {
                  const prop = propById.get(u.propertyId)
                  const tenancy = activeTenancyByUnit.get(u.id)
                  const monthlyMinor = Math.round(
                    (u.weeklyRentMinorGbp * 52) / 12
                  )
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="text-sm font-bold text-slate-900">
                        {u.unitLabel}
                        {u.notes ? (
                          <div className="text-xs font-normal text-slate-500">
                            {u.notes}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-sm text-slate-700">
                        {prop?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {tenancy ? (
                          <span className="font-semibold text-slate-900">
                            {tenancy.displayName}
                          </span>
                        ) : (
                          <span className="text-slate-500">Empty</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm font-bold tabular-nums">
                        {formatMoneyFromGbp(monthlyMinor)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {tenancy ? (
                            <EditTenancyDialog tenancy={tenancy} />
                          ) : null}
                          <EditUnitDialog
                            properties={dataset.properties}
                            unit={u}
                          />
                          <ConfirmDeleteDialog
                            entityType="unit"
                            entityId={u.id}
                            title={`Delete flat "${u.displayName}"?`}
                            description="Deletes this flat and its records."
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
