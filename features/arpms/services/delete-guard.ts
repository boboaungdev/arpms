export interface DeleteBlockerCounts {
  unitsCount?: number
  tenanciesCount: number
  incomeCount: number
  expensesCount: number
  complianceCount: number
}

function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`
): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function formatDeleteBlockerWarning(
  entityName: string,
  counts: DeleteBlockerCounts
): string | null {
  const parts: string[] = []
  if ((counts.unitsCount ?? 0) > 0) {
    parts.push(pluralize(counts.unitsCount ?? 0, "flat"))
  }
  if (counts.tenanciesCount > 0) {
    parts.push(pluralize(counts.tenanciesCount, "tenant", "tenants"))
  }
  if (counts.incomeCount > 0) {
    parts.push(pluralize(counts.incomeCount, "income record"))
  }
  if (counts.expensesCount > 0) {
    parts.push(
      pluralize(counts.expensesCount, "expense/entry", "expenses/entries")
    )
  }
  if (counts.complianceCount > 0) {
    parts.push(pluralize(counts.complianceCount, "certificate"))
  }

  if (parts.length === 0) return null

  return `Unable to delete "${entityName}": linked data exists (${parts.join(", ")}). Remove those records first.`
}
