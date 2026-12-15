import Link from "next/link"
import {
  ArrowLeft,
  Building2,
  DoorOpen,
  Edit3,
  PlusCircle,
  UserPlus,
} from "lucide-react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PmsDeleteButton } from "@/features/arpms/components/pms-delete-button"
import {
  PmsFlatForm,
  PmsPropertyForm,
  PmsTenantForm,
} from "@/features/arpms/components/pms-property-forms"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { requireSession } from "@/features/auth/services/session.service"
import { formatMoneyFromGbp } from "@/lib/format/money"

export default async function SetupPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const [, dataset] = await Promise.all([
    requireSession(),
    getPortfolioDataset(),
  ])

  const addKind = pickParam(sp.add) || ""
  const editPropId = pickParam(sp.editProperty) || ""
  const editUnitId = pickParam(sp.editUnit) || ""
  const editTenantId = pickParam(sp.editTenant) || ""

  const editingProp = editPropId
    ? dataset.properties.find((p) => p.id === editPropId)
    : undefined
  const editingUnit = editUnitId
    ? dataset.units.find((u) => u.id === editUnitId)
    : undefined
  const editingTenant = editTenantId
    ? dataset.tenancies.find((t) => t.id === editTenantId)
    : undefined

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
            className="inline-flex h-11 items-center gap-2 border-2 border-slate-400 bg-white px-5 text-base font-bold text-slate-900 hover:bg-slate-100"
          >
            <ArrowLeft className="size-5" />
            HOME
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            PROPERTIES &amp; FLATS
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Link
            href="/properties?add=property"
            className="inline-flex h-11 items-center justify-center gap-1.5 bg-amber-600 px-4 text-sm font-bold text-white hover:bg-amber-700 sm:px-5 sm:text-base"
          >
            <PlusCircle className="size-5" />
            + ADD PROPERTY
          </Link>
          <Link
            href="/properties?add=unit"
            className="inline-flex h-11 items-center justify-center gap-1.5 bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800 sm:px-5 sm:text-base"
          >
            <DoorOpen className="size-5" />
            + ADD FLAT
          </Link>
          <Link
            href="/properties?add=tenant"
            className="inline-flex h-11 items-center justify-center gap-1.5 bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 sm:px-5 sm:text-base"
          >
            <UserPlus className="size-5" />
            + ADD TENANT
          </Link>
        </div>
      </div>

      {/* Inline Forms (Zero Popup Dialogs) */}
      {addKind === "property" || editingProp ? (
        <PmsPropertyForm property={editingProp} />
      ) : null}

      {addKind === "unit" || editingUnit ? (
        <PmsFlatForm properties={dataset.properties} unit={editingUnit} />
      ) : null}

      {addKind === "tenant" || editingTenant ? (
        <PmsTenantForm
          properties={dataset.properties}
          units={dataset.units}
          tenancy={editingTenant}
        />
      ) : null}

      {/* Properties Table */}
      <div className="border-2 border-slate-300 bg-white">
        <div className="flex items-center gap-2 border-b-2 border-slate-300 bg-slate-100 px-4 py-3 text-lg font-bold text-slate-900">
          <Building2 className="size-5 text-amber-600" />
          PROPERTIES ({dataset.properties.length})
        </div>

        <div className="divide-y-2 divide-slate-200 md:hidden">
          {dataset.properties.length === 0 ? (
            <p className="py-8 text-center text-base text-slate-500">
              No properties yet.
            </p>
          ) : (
            dataset.properties.map((p) => {
              const propUnits = unitsByProperty.get(p.id) ?? []
              return (
                <div key={p.id} className="space-y-2.5 p-4">
                  <div className="text-lg font-bold text-slate-900">
                    {p.name}
                  </div>
                  <div className="text-sm text-slate-700">
                    {p.street}, {p.city} {p.postcode}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {propUnits.map((u) => (
                      <span
                        key={u.id}
                        className="inline-block border border-slate-400 bg-slate-100 px-2.5 py-0.5 font-mono text-sm font-bold text-slate-900"
                      >
                        {u.unitLabel}
                      </span>
                    ))}
                  </div>
                  {p.notes ? (
                    <div className="text-sm text-slate-600">
                      Notes: {p.notes}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <Link
                      href={`/properties?editProperty=${p.id}`}
                      className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
                    >
                      <Edit3 className="size-4" />
                      EDIT
                    </Link>
                    <PmsDeleteButton entityType="property" entityId={p.id} />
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
                <TableHead className="text-sm font-bold text-slate-900">
                  ADDRESS
                </TableHead>
                <TableHead className="text-sm font-bold text-slate-900">
                  FLATS
                </TableHead>
                <TableHead className="text-sm font-bold text-slate-900">
                  NOTES
                </TableHead>
                <TableHead className="text-right text-sm font-bold text-slate-900">
                  ACTIONS
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.properties.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-8 text-center text-lg text-slate-500"
                  >
                    No properties yet.
                  </TableCell>
                </TableRow>
              ) : (
                dataset.properties.map((p) => {
                  const propUnits = unitsByProperty.get(p.id) ?? []
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="text-base font-bold text-slate-900">
                          {p.name}
                        </div>
                        <div className="text-sm text-slate-700">
                          {p.street}, {p.city} {p.postcode}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          {propUnits.length === 0 ? (
                            <span className="text-sm text-slate-500">
                              No flats
                            </span>
                          ) : (
                            propUnits.map((u) => (
                              <span
                                key={u.id}
                                className="inline-block border border-slate-400 bg-slate-100 px-2.5 py-0.5 font-mono text-sm font-bold text-slate-900"
                              >
                                {u.unitLabel}
                              </span>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-slate-700">
                        {p.notes || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/properties?editProperty=${p.id}`}
                            className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3.5 text-sm font-bold text-white hover:bg-blue-800"
                          >
                            <Edit3 className="size-4" />
                            EDIT
                          </Link>
                          <PmsDeleteButton
                            entityType="property"
                            entityId={p.id}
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
        <div className="flex items-center gap-2 border-b-2 border-slate-300 bg-slate-100 px-4 py-3 text-lg font-bold text-slate-900">
          <DoorOpen className="size-5 text-blue-700" />
          FLATS &amp; TENANTS ({dataset.units.length})
        </div>

        <div className="divide-y-2 divide-slate-200 md:hidden">
          {dataset.units.map((u) => {
            const prop = propById.get(u.propertyId)
            const tenancy = activeTenancyByUnit.get(u.id)
            const monthlyMinor = Math.round((u.weeklyRentMinorGbp * 52) / 12)
            return (
              <div key={u.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      {u.unitLabel} — {prop?.name ?? ""}
                    </div>
                    <div className="text-base font-semibold text-blue-700">
                      Tenant: {tenancy?.displayName ?? "Empty"}
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-base font-bold">
                      {formatMoneyFromGbp(monthlyMinor)}
                    </div>
                    {tenancy ? (
                      <div className="text-xs font-bold text-slate-600">
                        Dep: {formatMoneyFromGbp(tenancy.depositMinorGbp)}
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {tenancy ? (
                    <Link
                      href={`/properties?editTenant=${tenancy.id}`}
                      className="inline-flex h-10 items-center gap-1.5 bg-emerald-700 px-3.5 text-sm font-bold text-white hover:bg-emerald-800"
                    >
                      <Edit3 className="size-4" />
                      TENANT
                    </Link>
                  ) : null}
                  <Link
                    href={`/properties?editUnit=${u.id}`}
                    className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3.5 text-sm font-bold text-white hover:bg-blue-800"
                  >
                    <Edit3 className="size-4" />
                    FLAT
                  </Link>
                  <PmsDeleteButton entityType="unit" entityId={u.id} />
                </div>
              </div>
            )
          })}
        </div>

        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="text-sm font-bold text-slate-900">
                  FLAT
                </TableHead>
                <TableHead className="text-sm font-bold text-slate-900">
                  PROPERTY
                </TableHead>
                <TableHead className="text-sm font-bold text-slate-900">
                  TENANT
                </TableHead>
                <TableHead className="text-right text-sm font-bold text-slate-900">
                  RENT
                </TableHead>
                <TableHead className="text-right text-sm font-bold text-slate-900">
                  DEPOSIT
                </TableHead>
                <TableHead className="text-right text-sm font-bold text-slate-900">
                  ACTIONS
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.units.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-lg text-slate-500"
                  >
                    No flats yet.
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
                      <TableCell>
                        <div className="text-base font-bold text-slate-900">
                          {u.unitLabel}
                        </div>
                        {u.notes ? (
                          <div className="text-sm text-slate-600">
                            {u.notes}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-base text-slate-800">
                        {prop?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-base">
                        {tenancy ? (
                          <span className="font-bold text-blue-700">
                            {tenancy.displayName}
                          </span>
                        ) : (
                          <span className="text-slate-500">Empty</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-base font-bold tabular-nums">
                        {formatMoneyFromGbp(monthlyMinor)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-base font-bold text-blue-700 tabular-nums">
                        {tenancy
                          ? formatMoneyFromGbp(tenancy.depositMinorGbp)
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {tenancy ? (
                            <Link
                              href={`/properties?editTenant=${tenancy.id}`}
                              className="inline-flex h-10 items-center gap-1.5 bg-emerald-700 px-3.5 text-sm font-bold text-white hover:bg-emerald-800"
                            >
                              <Edit3 className="size-4" />
                              TENANT
                            </Link>
                          ) : null}
                          <Link
                            href={`/properties?editUnit=${u.id}`}
                            className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3.5 text-sm font-bold text-white hover:bg-blue-800"
                          >
                            <Edit3 className="size-4" />
                            FLAT
                          </Link>
                          <PmsDeleteButton entityType="unit" entityId={u.id} />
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
