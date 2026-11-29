import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from "date-fns"

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function getReferenceTodayIso(): string {
  return format(new Date(), "yyyy-MM-dd")
}

export function isValidIsoDate(value?: string | null): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false
  const parsed = parseISO(value)
  return isValid(parsed)
}

export function formatDisplayDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate
  return format(parseISO(isoDate), "dd MMM yyyy")
}

export function formatShortDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate
  return format(parseISO(isoDate), "dd MMM")
}

export function formatMonthYear(yearMonth: string): string {
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) return yearMonth
  return format(parseISO(`${yearMonth}-01`), "MMMM yyyy")
}

export function addWeeksIso(isoDate: string, weeks: number): string {
  const parsed = parseISO(isoDate)
  return format(addDays(parsed, weeks * 7), "yyyy-MM-dd")
}

export function generateWeeklyThursdays(
  startThursdayIso: string,
  count = 52
): string[] {
  const dates: string[] = []
  for (let i = 0; i < count; i++) {
    dates.push(addWeeksIso(startThursdayIso, i))
  }
  return dates
}

/**
 * Finds the first Thursday on or after April 1st for a UK tax year starting in `startYear`.
 */
export function getFirstThursdayOfTaxYear(startYear: number): string {
  const apr1 = parseISO(`${startYear}-04-01`)
  const day = apr1.getDay() // 0=Sun..4=Thu..6=Sat
  const delta = (4 - day + 7) % 7
  return format(addDays(apr1, delta), "yyyy-MM-dd")
}

export interface UkTaxYearMonth {
  yearMonth: string // YYYY-MM
  monthName: string // e.g. "April"
  year: number
  label: string // e.g. "April 2020"
}

export function getCurrentUkTaxYearStartYear(referenceDate = new Date()): number {
  const year = referenceDate.getUTCFullYear()
  const month = referenceDate.getUTCMonth() + 1 // 1..12
  return month >= 4 ? year : year - 1
}

export function buildUkTaxYearRecord(startYear: number): {
  id: string
  label: string
  shortCode: string
  startDate: string
  endDate: string
} {
  const nextShort = String(startYear + 1).slice(-2)
  const startDate = getFirstThursdayOfTaxYear(startYear)
  const endDate = addWeeksIso(startDate, 51)
  return {
    id: `fy-${startYear}-${nextShort}`,
    label: `FY ${startYear}–${nextShort}`,
    shortCode: `${String(startYear).slice(-2)}-${nextShort}`,
    startDate,
    endDate,
  }
}

/**
 * Returns the 12 UK financial year months (April -> March) for a tax year ID or startDate.
 */
export function getUkTaxYearMonths(taxYearStartIso: string): UkTaxYearMonth[] {
  const startYear =
    Number(taxYearStartIso.slice(0, 4)) || getCurrentUkTaxYearStartYear()
  const months: UkTaxYearMonth[] = []
  for (let offset = 0; offset < 12; offset++) {
    const monthIndex = (3 + offset) % 12 // 3 = April (0-indexed)
    const year = offset < 9 ? startYear : startYear + 1
    const mm = String(monthIndex + 1).padStart(2, "0")
    const ym = `${year}-${mm}`
    const parsed = parseISO(`${ym}-01`)
    months.push({
      yearMonth: ym,
      monthName: format(parsed, "MMMM"),
      year,
      label: format(parsed, "MMMM yyyy"),
    })
  }
  return months
}

/**
 * Given any date YYYY-MM-DD, returns the Thursday W.COMM bucket on or before that date.
 */
export function snapToThursdayWcomm(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate
  const d = parseISO(isoDate)
  const day = d.getDay() // 4 = Thursday
  const diff = (day - 4 + 7) % 7
  return format(addDays(d, -diff), "yyyy-MM-dd")
}

export function daysUntilDate(targetIso: string, fromIso?: string): number {
  if (!isValidIsoDate(targetIso)) return 999
  const base = fromIso && isValidIsoDate(fromIso) ? parseISO(fromIso) : parseISO(getReferenceTodayIso())
  return differenceInCalendarDays(parseISO(targetIso), base)
}
