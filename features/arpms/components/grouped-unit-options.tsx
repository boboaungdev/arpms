import type { Property, RentalUnit } from "@/features/arpms/types/domain"

export function GroupedUnitOptions({
  properties,
  units,
  formatUnitLabel,
}: {
  properties: Property[]
  units: RentalUnit[]
  formatUnitLabel?: (unit: RentalUnit) => string
}) {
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

  return (
    <>
      {properties.map((prop) => {
        const propUnits = unitsByProp.get(prop.id) ?? []
        if (propUnits.length === 0) return null
        return (
          <optgroup key={prop.id} label={prop.name}>
            {propUnits.map((u) => (
              <option key={u.id} value={u.id}>
                {labelFor(u)}
              </option>
            ))}
          </optgroup>
        )
      })}
      {orphanUnits.length > 0 ? (
        <optgroup label="Other Properties">
          {orphanUnits.map((u) => (
            <option key={u.id} value={u.id}>
              {labelFor(u)}
            </option>
          ))}
        </optgroup>
      ) : null}
    </>
  )
}
