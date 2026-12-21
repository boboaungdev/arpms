import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isValid,
  parse,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns"

import { APP_CONSTANTS } from "@/constants/app"

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const YEAR_MONTH_RE = /^\d{4}-\d{2}$/
const YEAR_RE = /^\d{4}$/

export type PeriodMode = "monthly" | "weekly" | "yearly" | "custom" | "all"

export interface ResolvedPeriodRange {
  mode: PeriodMode
  startDate: string
  endDate: string
  label: string
  shortLabel: string
  yearMonth: string
  weekStart: string
  yearValue: string
}

const ZONED_FORMATTERS = new Map<string, Intl.DateTimeFormat>()

function getZonedFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = ZONED_FORMATTERS.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
    ZONED_FORMATTERS.set(timeZone, formatter)
  }
  return formatter
}

function getZonedDateParts(
  date: Date,
  timeZone: string = APP_CONSTANTS.TIME_ZONE
): {
  year: string
  month: string
  day: string
  hour: string
  minute: string
  second: string
} {
  const parts = getZonedFormatter(timeZone).formatToParts(date)
  const map: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value
  }
  return {
    year: map.year ?? "1970",
    month: map.month ?? "01",
    day: map.day ?? "01",
    hour: map.hour === "24" ? "00" : (map.hour ?? "00"),
    minute: map.minute ?? "00",
    second: map.second ?? "00",
  }
}

export function getReferenceTodayIso(referenceDate = new Date()): string {
  const { year, month, day } = getZonedDateParts(referenceDate)
  return `${year}-${month}-${day}`
}

export function getCurrentYearMonth(referenceDate = new Date()): string {
  const { year, month } = getZonedDateParts(referenceDate)
  return `${year}-${month}`
}

export function getCurrentWeekStartIso(referenceDate = new Date()): string {
  const todayIso = getReferenceTodayIso(referenceDate)
  return format(
    startOfWeek(parseISO(todayIso), { weekStartsOn: 1 }),
    "yyyy-MM-dd"
  )
}

export function isValidIsoDate(value?: string | null): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false
  const parsed = parseISO(value)
  return isValid(parsed)
}

export function isNotFutureIsoDate(value?: string | null): boolean {
  if (!isValidIsoDate(value)) return false
  return value <= getReferenceTodayIso()
}

export function parseDmyToIso(raw?: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  if (ISO_DATE_RE.test(trimmed)) {
    return isValidIsoDate(trimmed) ? trimmed : null
  }

  let dayStr = ""
  let monthStr = ""
  let yearStr = ""

  const sepMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed)
  if (sepMatch) {
    dayStr = sepMatch[1]!
    monthStr = sepMatch[2]!
    yearStr = sepMatch[3]!
  } else {
    const compactMatch = /^(\d{2})(\d{2})(\d{4})$/.exec(trimmed)
    if (!compactMatch) return null
    dayStr = compactMatch[1]!
    monthStr = compactMatch[2]!
    yearStr = compactMatch[3]!
  }

  const d = Number(dayStr)
  const m = Number(monthStr)
  const y = Number(yearStr)
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
    return null
  }

  const normalizedDmy = `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`
  const parsed = parse(normalizedDmy, "dd/MM/yyyy", new Date())
  if (!isValid(parsed)) return null
  if (format(parsed, "dd/MM/yyyy") !== normalizedDmy) return null

  return format(parsed, "yyyy-MM-dd")
}

export function normalizeDateInputToIso(raw?: string | null): string {
  const trimmed = (raw ?? "").trim()
  return parseDmyToIso(trimmed) ?? trimmed
}

export function isValidYearMonth(value?: string | null): value is string {
  if (!value || !YEAR_MONTH_RE.test(value)) return false
  const parsed = parseISO(`${value}-01`)
  return isValid(parsed)
}

export function getMonthBounds(yearMonth: string): {
  startDate: string
  endDate: string
  label: string
} {
  const safeYm = isValidYearMonth(yearMonth) ? yearMonth : getCurrentYearMonth()
  const base = parseISO(`${safeYm}-01`)
  return {
    startDate: format(startOfMonth(base), "yyyy-MM-dd"),
    endDate: format(endOfMonth(base), "yyyy-MM-dd"),
    label: format(base, "MMMM yyyy"),
  }
}

export function listYearMonthsInRange(
  startDate: string,
  endDate: string,
  maxMonths = 18
): Array<{ yearMonth: string; shortLabel: string; label: string }> {
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) return []
  const startMonth = startOfMonth(parseISO(startDate))
  const endMonth = startOfMonth(parseISO(endDate))
  const out: Array<{ yearMonth: string; shortLabel: string; label: string }> =
    []
  let cursor = startMonth
  while (cursor <= endMonth && out.length < maxMonths) {
    out.push({
      yearMonth: format(cursor, "yyyy-MM"),
      shortLabel: format(cursor, "MMM yy"),
      label: format(cursor, "MMMM yyyy"),
    })
    cursor = addMonths(cursor, 1)
  }
  return out
}

export function resolvePeriodRange(params: {
  mode?: string
  month?: string
  week?: string
  year?: string
  from?: string
  to?: string
  fallbackTaxYear?: { id: string; label: string; startDate: string }
}): ResolvedPeriodRange {
  const todayIso = getReferenceTodayIso()
  const defaultYm = getCurrentYearMonth()
  const defaultWeek = getCurrentWeekStartIso()
  const defaultYearValue = params.fallbackTaxYear?.id ?? todayIso.slice(0, 4)

  const rawMode = params.mode
  const mode: PeriodMode =
    rawMode === "weekly" ||
    rawMode === "yearly" ||
    rawMode === "custom" ||
    rawMode === "all"
      ? rawMode
      : "monthly"

  const safeYm = isValidYearMonth(params.month) ? params.month : defaultYm
  const safeWeek = isValidIsoDate(params.week) ? params.week : defaultWeek
  const safeYearVal = params.year?.trim() || defaultYearValue

  if (mode === "all") {
    return {
      mode: "all",
      startDate: "1900-01-01",
      endDate: "2099-12-31",
      label: "All Dates",
      shortLabel: "All Dates",
      yearMonth: safeYm,
      weekStart: safeWeek,
      yearValue: safeYearVal,
    }
  }

  if (mode === "weekly") {
    const endDate = format(addDays(parseISO(safeWeek), 6), "yyyy-MM-dd")
    return {
      mode: "weekly",
      startDate: safeWeek,
      endDate,
      label: `${format(parseISO(safeWeek), "dd MMM")} – ${format(parseISO(endDate), "dd MMM yyyy")}`,
      shortLabel: `Wk ${format(parseISO(safeWeek), "dd MMM")}`,
      yearMonth: safeWeek.slice(0, 7),
      weekStart: safeWeek,
      yearValue: safeYearVal,
    }
  }

  if (mode === "yearly") {
    if (YEAR_RE.test(safeYearVal)) {
      return {
        mode: "yearly",
        startDate: `${safeYearVal}-01-01`,
        endDate: `${safeYearVal}-12-31`,
        label: `Calendar Year ${safeYearVal}`,
        shortLabel: safeYearVal,
        yearMonth: safeYm,
        weekStart: safeWeek,
        yearValue: safeYearVal,
      }
    }
    const fyStartYear =
      Number(params.fallbackTaxYear?.startDate.slice(0, 4)) ||
      getCurrentUkTaxYearStartYear()
    const startDate = `${fyStartYear}-04-01`
    const endDate = `${fyStartYear + 1}-03-31`
    return {
      mode: "yearly",
      startDate,
      endDate,
      label: params.fallbackTaxYear?.label
        ? `${params.fallbackTaxYear.label} (Apr ${fyStartYear} – Mar ${fyStartYear + 1})`
        : `Apr ${fyStartYear} – Mar ${fyStartYear + 1}`,
      shortLabel:
        params.fallbackTaxYear?.label ??
        `${fyStartYear}–${String(fyStartYear + 1).slice(-2)}`,
      yearMonth: safeYm,
      weekStart: safeWeek,
      yearValue: safeYearVal,
    }
  }

  if (mode === "custom") {
    const normalizedFrom = normalizeDateInputToIso(params.from)
    const normalizedTo = normalizeDateInputToIso(params.to)
    const rawFrom = isValidIsoDate(normalizedFrom)
      ? normalizedFrom
      : `${todayIso.slice(0, 7)}-01`
    const rawTo = isValidIsoDate(normalizedTo) ? normalizedTo : todayIso
    const [startDate, endDate] =
      rawFrom <= rawTo ? [rawFrom, rawTo] : [rawTo, rawFrom]
    return {
      mode: "custom",
      startDate,
      endDate,
      label: `${format(parseISO(startDate), "dd/MM/yyyy")} → ${format(parseISO(endDate), "dd/MM/yyyy")}`,
      shortLabel: `${format(parseISO(startDate), "dd/MM")} – ${format(parseISO(endDate), "dd/MM")}`,
      yearMonth: endDate.slice(0, 7),
      weekStart: safeWeek,
      yearValue: safeYearVal,
    }
  }

  const bounds = getMonthBounds(safeYm)
  return {
    mode: "monthly",
    startDate: bounds.startDate,
    endDate: bounds.endDate,
    label: bounds.label,
    shortLabel: format(parseISO(`${safeYm}-01`), "MMM yyyy"),
    yearMonth: safeYm,
    weekStart: safeWeek,
    yearValue: safeYearVal,
  }
}

export function formatDisplayDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate
  return format(parseISO(isoDate), "dd/MM/yyyy")
}

export function formatShortDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate
  return format(parseISO(isoDate), "dd/MM")
}

function toValidDate(value: string | Date): Date | null {
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatDisplayDateTime(
  value: string | Date,
  timeZone: string = APP_CONSTANTS.TIME_ZONE
): string {
  const d = toValidDate(value)
  if (!d) return String(value)
  const { day, month, year, hour, minute } = getZonedDateParts(d, timeZone)
  return `${day}/${month}/${year} ${hour}:${minute}`
}

export function formatDisplayDateTimeSeconds(
  value: string | Date,
  timeZone: string = APP_CONSTANTS.TIME_ZONE
): string {
  const d = toValidDate(value)
  if (!d) return String(value)
  const { day, month, year, hour, minute, second } = getZonedDateParts(
    d,
    timeZone
  )
  return `${day}/${month}/${year} ${hour}:${minute}:${second}`
}

export function formatDisplayTime24(
  value: string | Date,
  timeZone: string = APP_CONSTANTS.TIME_ZONE
): string {
  const d = toValidDate(value)
  if (!d) return ""
  const { hour, minute } = getZonedDateParts(d, timeZone)
  return `${hour}:${minute}`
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

export function getCurrentUkTaxYearStartYear(
  referenceDate = new Date()
): number {
  const { year, month } = getZonedDateParts(referenceDate)
  const yearNum = Number(year)
  const monthNum = Number(month) // 1..12
  return monthNum >= 4 ? yearNum : yearNum - 1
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
  const base =
    fromIso && isValidIsoDate(fromIso)
      ? parseISO(fromIso)
      : parseISO(getReferenceTodayIso())
  return differenceInCalendarDays(parseISO(targetIso), base)
}

/**
 * Selects the financial year covering the reference date (defaults to today),
 * falling back to the latest financial year started on or before that date.
 */
export function pickActiveTaxYear<
  T extends { id: string; startDate: string; endDate: string },
>(taxYears: T[], referenceDateIso?: string): T | undefined {
  if (taxYears.length === 0) return undefined
  const ref =
    referenceDateIso && isValidIsoDate(referenceDateIso)
      ? referenceDateIso
      : getReferenceTodayIso()

  const covering = taxYears.find(
    (ty) => ty.startDate <= ref && ref <= ty.endDate
  )
  if (covering) return covering

  const startedBefore = taxYears
    .filter((ty) => ty.startDate <= ref)
    .sort((a, b) => b.startDate.localeCompare(a.startDate))[0]
  if (startedBefore) return startedBefore

  return taxYears[taxYears.length - 1] ?? taxYears[0]
}
