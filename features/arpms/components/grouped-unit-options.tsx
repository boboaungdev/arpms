import type * as React from "react"

import type { AppSelectGroup } from "@/features/arpms/components/app-select"
import type { Property, RentalUnit } from "@/features/arpms/types/domain"

export function buildGroupedUnitSelectGroups(
  properties: Property[],
  units: RentalUnit[],
  formatUnitLabel?: (unit: RentalUnit) => string,
  unitIcon?: React.ReactNode
): AppSelectGroup[] {
  const unitsByProp = new Map<string, RentalUnit[]>()
  for (const unit of units) {
    const arr = unitsByProp.get(unit.propertyId) ?? []
    arr.push(unit)
    unitsByProp.set(unit.propertyId, arr)
  }

  const propIds = new Set(properties.map((p) => p.id))
  const orphanUnits = units.filter((u) => !propIds.has(u.propertyId))
  const labelFor = (u: RentalUnit) =>
    formatUnitLabel ? formatUnitLabel(u) : u.unitLabel

  const groups: AppSelectGroup[] = []
  for (const prop of properties) {
    const propUnits = unitsByProp.get(prop.id) ?? []
    if (propUnits.length === 0) continue
    groups.push({
      label: prop.name,
      options: propUnits.map((u) => ({
        value: u.id,
        label: labelFor(u),
        selectedLabel: `${u.unitLabel} (${prop.name})`,
        icon: unitIcon,
      })),
    })
  }

  if (orphanUnits.length > 0) {
    groups.push({
      label: "Other Properties",
      options: orphanUnits.map((u) => ({
        value: u.id,
        label: labelFor(u),
        icon: unitIcon,
      })),
    })
  }

  return groups
}

export function GroupedUnitOptions({
  properties,
  units,
  formatUnitLabel,
}: {
  properties: Property[]
  units: RentalUnit[]
  formatUnitLabel?: (unit: RentalUnit) => string
}) {
  const groups = buildGroupedUnitSelectGroups(
    properties,
    units,
    formatUnitLabel
  )

  return (
    <>
      {groups.map((grp) => (
        <optgroup key={grp.label} label={grp.label}>
          {grp.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  )
}
