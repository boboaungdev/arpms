export type ActionResult = {
  ok: boolean
  message: string
  extraId?: string
}

export interface ParsedDirectoryRow {
  addressUnit: string
  propertyName: string
  unitLabel: string
  tenantName: string
  weeklyRentMinorGbp: number
  notes: string
  isVacant: boolean
}

export interface CsvParseResult {
  rows: ParsedDirectoryRow[]
  warnings: string[]
}
