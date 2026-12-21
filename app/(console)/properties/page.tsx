import Link from "next/link"
import { ArrowLeft, DoorOpen, PlusCircle, UserPlus } from "lucide-react"

import { PmsPropertiesDirectory } from "@/features/arpms/components/pms-properties-directory"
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
import { formatDeleteBlockerWarning } from "@/features/arpms/services/delete-guard"
import { requireSession } from "@/features/auth/services/session.service"

function incrementCount(map: Map<string, number>, key: string | undefined) {
  if (!key) return
  map.set(key, (map.get(key) ?? 0) + 1)
}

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
  const defaultPropertyId = pickParam(sp.propertyId) || ""
  const defaultUnitId = pickParam(sp.unitId) || ""

  const editingProp = editPropId
    ? dataset.properties.find((p) => p.id === editPropId)
    : undefined
  const editingUnit = editUnitId
    ? dataset.units.find((u) => u.id === editUnitId)
    : undefined
  const editingTenant = editTenantId
    ? dataset.tenancies.find((t) => t.id === editTenantId)
    : undefined

  const unitTenancyCounts = new Map<string, number>()
  for (const t of dataset.tenancies) {
    incrementCount(unitTenancyCounts, t.unitId)
  }

  const unitIncomeCounts = new Map<string, number>()
  for (const p of dataset.allRentPayments) {
    incrementCount(unitIncomeCounts, p.unitId)
  }

  const unitExpenseCounts = new Map<string, number>()
  const propExpenseCounts = new Map<string, number>()
  for (const op of dataset.operationalEntries) {
    incrementCount(propExpenseCounts, op.propertyId)
    incrementCount(unitExpenseCounts, op.unitId)
  }

  const unitComplianceCounts = new Map<string, number>()
  const propComplianceCounts = new Map<string, number>()
  for (const cert of dataset.complianceRecords) {
    incrementCount(propComplianceCounts, cert.propertyId)
    incrementCount(unitComplianceCounts, cert.unitId)
  }

  const unitBlockReasons: Record<string, string> = {}
  const propUnitCounts = new Map<string, number>()
  const propTenancyCounts = new Map<string, number>()
  const propIncomeCounts = new Map<string, number>()

  for (const u of dataset.units) {
    propUnitCounts.set(
      u.propertyId,
      (propUnitCounts.get(u.propertyId) ?? 0) + 1
    )
    const tenCount = unitTenancyCounts.get(u.id) ?? 0
    const incCount = unitIncomeCounts.get(u.id) ?? 0
    propTenancyCounts.set(
      u.propertyId,
      (propTenancyCounts.get(u.propertyId) ?? 0) + tenCount
    )
    propIncomeCounts.set(
      u.propertyId,
      (propIncomeCounts.get(u.propertyId) ?? 0) + incCount
    )

    const unitWarning = formatDeleteBlockerWarning(u.displayName, {
      tenanciesCount: tenCount,
      incomeCount: incCount,
      expensesCount: unitExpenseCounts.get(u.id) ?? 0,
      complianceCount: unitComplianceCounts.get(u.id) ?? 0,
    })
    if (unitWarning) {
      unitBlockReasons[u.id] = unitWarning
    }
  }

  const propertyBlockReasons: Record<string, string> = {}
  for (const p of dataset.properties) {
    const propWarning = formatDeleteBlockerWarning(p.name, {
      unitsCount: propUnitCounts.get(p.id) ?? 0,
      tenanciesCount: propTenancyCounts.get(p.id) ?? 0,
      incomeCount: propIncomeCounts.get(p.id) ?? 0,
      expensesCount: propExpenseCounts.get(p.id) ?? 0,
      complianceCount: propComplianceCounts.get(p.id) ?? 0,
    })
    if (propWarning) {
      propertyBlockReasons[p.id] = propWarning
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="inline-flex h-10 shrink-0 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100 sm:h-11 sm:px-5 sm:text-base"
          >
            <ArrowLeft className="size-4 sm:size-5" />
            HOME
          </Link>
          <h1 className="text-xl font-bold whitespace-nowrap text-slate-900 sm:text-2xl">
            PROPERTIES &amp; FLATS
          </h1>
        </div>

        <div className="grid w-full grid-cols-1 gap-2 min-[480px]:grid-cols-3 lg:flex lg:w-auto lg:flex-wrap lg:items-center">
          <Link
            href="/properties?add=property"
            className="inline-flex h-10 items-center justify-center gap-1.5 bg-amber-600 px-3 text-sm font-bold whitespace-nowrap text-white hover:bg-amber-700 sm:h-11 sm:px-4 sm:text-base"
          >
            <PlusCircle className="size-4 shrink-0 sm:size-5" />+ ADD PROPERTY
          </Link>
          <Link
            href="/properties?add=unit"
            className="inline-flex h-10 items-center justify-center gap-1.5 bg-blue-700 px-3 text-sm font-bold whitespace-nowrap text-white hover:bg-blue-800 sm:h-11 sm:px-4 sm:text-base"
          >
            <DoorOpen className="size-4 shrink-0 sm:size-5" />+ ADD FLAT
          </Link>
          <Link
            href="/properties?add=tenant"
            className="inline-flex h-10 items-center justify-center gap-1.5 bg-emerald-700 px-3 text-sm font-bold whitespace-nowrap text-white hover:bg-emerald-800 sm:h-11 sm:px-4 sm:text-base"
          >
            <UserPlus className="size-4 shrink-0 sm:size-5" />+ ADD TENANT
          </Link>
        </div>
      </div>

      {/* Inline Forms (Zero Popup Dialogs) */}
      {addKind === "property" || editingProp ? (
        <PmsPropertyForm
          key={editingProp?.id ?? "new-property"}
          property={editingProp}
        />
      ) : null}

      {addKind === "unit" || editingUnit ? (
        <PmsFlatForm
          key={editingUnit?.id ?? `new-unit-${defaultPropertyId}`}
          properties={dataset.properties}
          unit={editingUnit}
          defaultPropertyId={defaultPropertyId}
        />
      ) : null}

      {addKind === "tenant" || editingTenant ? (
        <PmsTenantForm
          key={editingTenant?.id ?? `new-tenant-${defaultUnitId}`}
          properties={dataset.properties}
          units={dataset.units}
          tenancy={editingTenant}
          defaultUnitId={defaultUnitId}
        />
      ) : null}

      {/* Categorized & Reorderable Properties & Flats Directory */}
      <PmsPropertiesDirectory
        properties={dataset.properties}
        units={dataset.units}
        tenancies={dataset.tenancies}
        propertyBlockReasons={propertyBlockReasons}
        unitBlockReasons={unitBlockReasons}
      />
    </div>
  )
}
