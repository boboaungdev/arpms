import { isValidIsoDate } from "@/lib/format/date"
import { parseMajorToMinor } from "@/lib/format/money"
import type {
  CsvParseResult,
  ParsedDirectoryRow,
} from "@/features/arpms/types/actions"

function splitCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim())
      current = ""
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

/**
 * Pure parser for either a 4-column Master Directory CSV (Address, Tenant Name, Rent (Weekly), Notes)
 * or full legacy PMS sheet CSV exports. Safe to run in both client previews and server services.
 */
export function parseLegacyDirectoryCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const rows: ParsedDirectoryRow[] = []
  const warnings: string[] = []

  let inDirectoryBlock = false
  for (const line of lines) {
    const cols = splitCsvLine(line)
    const first = cols[0] ?? ""
    const second = cols[1] ?? ""
    const third = cols[2] ?? ""

    if (
      first.toLowerCase() === "address" &&
      second.toLowerCase().includes("tenant")
    ) {
      inDirectoryBlock = true
      continue
    }

    if (first.toUpperCase().startsWith("SUMMARY")) {
      inDirectoryBlock = false
      continue
    }

    const looksLikeUnitRow =
      inDirectoryBlock ||
      (cols.length >= 3 &&
        first.includes(",") &&
        !isValidIsoDate(second) &&
        Number.isFinite(Number(third.replace(/[£,]/g, ""))))

    if (!looksLikeUnitRow) continue

    const numericRent = Number(third.replace(/[£,]/g, ""))
    if (!first || !Number.isFinite(numericRent) || numericRent <= 0) {
      if (first) {
        warnings.push(
          `Skipped "${first}" — invalid weekly rent "${third}".`
        )
      }
      continue
    }

    const parts = first.split(",")
    const propertyName = parts[0]?.trim() || first
    const unitLabel = parts.slice(1).join(",").trim() || "Unit 1"
    const tenantClean = second.trim()
    const isVacant = !tenantClean || tenantClean.toLowerCase() === "empty"

    rows.push({
      addressUnit: first,
      propertyName,
      unitLabel,
      tenantName: isVacant ? "Empty" : tenantClean,
      weeklyRentMinorGbp: parseMajorToMinor(numericRent),
      notes: cols[3] ?? "",
      isVacant,
    })
  }

  if (rows.length === 0) {
    warnings.push(
      'No directory rows found. Expected columns: Address, Tenant Name, Rent (Weekly), Notes (e.g. "173 Church, Flat 1",Eker.Steve,85,Notes).'
    )
  }

  return { rows, warnings }
}
