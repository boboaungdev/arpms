import {
  differenceInCalendarDays,
  endOfMonth,
  endOfQuarter,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  subMonths,
} from "date-fns"

export type DurationPreset =
  | "today"
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "ytd"
  | "all_time"
  | "custom"

export interface ResolvedDateRange {
  preset: DurationPreset
  from: string
  to: string
  label: string
  totalDays: number
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function getReferenceTodayIso(): string {
  return format(new Date(), "yyyy-MM-dd")
}

export function isValidIsoDate(value?: string | null): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false
  const parsed = parseISO(value)
  return isValid(parsed)
}

export function resolveDateRange(params: {
  preset?: string | null
  from?: string | null
  to?: string | null
  earliestOpenDate?: string
}): ResolvedDateRange {
  const todayIso = getReferenceTodayIso()
  const today = parseISO(todayIso)
  const earliest = isValidIsoDate(params.earliestOpenDate)
    ? params.earliestOpenDate
    : "2024-01-01"

  const rawPreset = params.preset as DurationPreset | undefined

  if (
    isValidIsoDate(params.from) &&
    isValidIsoDate(params.to) &&
    (!rawPreset || rawPreset === "custom")
  ) {
    const from = params.from <= params.to ? params.from : params.to
    const to = params.from <= params.to ? params.to : params.from
    return {
      preset: "custom",
      from,
      to,
      label: `${formatDisplayDate(from)} – ${formatDisplayDate(to)}`,
      totalDays: Math.max(1, differenceInCalendarDays(parseISO(to), parseISO(from)) + 1),
    }
  }

  let from = format(startOfMonth(today), "yyyy-MM-dd")
  let to = format(endOfMonth(today), "yyyy-MM-dd")
  let preset: DurationPreset = "this_month"
  let label = `This Month (${format(today, "MMM yyyy")})`

  switch (rawPreset) {
    case "today": {
      from = todayIso
      to = todayIso
      preset = "today"
      label = `Today (${formatDisplayDate(todayIso)})`
      break
    }
    case "last_month": {
      const prev = subMonths(today, 1)
      from = format(startOfMonth(prev), "yyyy-MM-dd")
      to = format(endOfMonth(prev), "yyyy-MM-dd")
      preset = "last_month"
      label = `Last Month (${format(prev, "MMM yyyy")})`
      break
    }
    case "this_quarter": {
      from = format(startOfQuarter(today), "yyyy-MM-dd")
      to = format(endOfQuarter(today), "yyyy-MM-dd")
      preset = "this_quarter"
      label = `Q${Math.floor(today.getMonth() / 3) + 1} ${today.getFullYear()}`
      break
    }
    case "ytd": {
      from = format(startOfYear(today), "yyyy-MM-dd")
      to = todayIso
      preset = "ytd"
      label = `Year to Date (${today.getFullYear()})`
      break
    }
    case "all_time": {
      from = earliest
      to = todayIso
      preset = "all_time"
      label = `Since Open Date (${formatDisplayDate(earliest)})`
      break
    }
    case "custom": {
      const safeFrom = isValidIsoDate(params.from) ? params.from : from
      const safeTo = isValidIsoDate(params.to) ? params.to : to
      from = safeFrom <= safeTo ? safeFrom : safeTo
      to = safeFrom <= safeTo ? safeTo : safeFrom
      preset = "custom"
      label = `${formatDisplayDate(from)} – ${formatDisplayDate(to)}`
      break
    }
    case "this_month":
    default: {
      // Default cleanly shows active Q4 / Nov 2026 or current month
      break
    }
  }

  return {
    preset,
    from,
    to,
    label,
    totalDays: Math.max(1, differenceInCalendarDays(parseISO(to), parseISO(from)) + 1),
  }
}

export function formatDisplayDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate
  return format(parseISO(isoDate), "dd MMM yyyy")
}

export function formatShortDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate
  return format(parseISO(isoDate), "dd MMM")
}

export function calculateOperatingDays(
  openDate: string,
  from: string,
  to: string
): {
  daysInRange: number
  totalDaysSinceOpen: number
  openedDuringOrAfterRange: boolean
} {
  const open = parseISO(openDate)
  const start = parseISO(from)
  const end = parseISO(to)
  const today = parseISO(getReferenceTodayIso())

  const totalDaysSinceOpen = Math.max(
    0,
    differenceInCalendarDays(today, open) + 1
  )

  if (end < open) {
    return {
      daysInRange: 0,
      totalDaysSinceOpen,
      openedDuringOrAfterRange: true,
    }
  }

  const effectiveStart = start > open ? start : open
  const daysInRange = Math.max(
    0,
    differenceInCalendarDays(end, effectiveStart) + 1
  )

  return {
    daysInRange,
    totalDaysSinceOpen,
    openedDuringOrAfterRange: open > start,
  }
}

export function daysUntilDate(targetIso: string): number {
  if (!isValidIsoDate(targetIso)) return 999
  const today = parseISO(getReferenceTodayIso())
  return differenceInCalendarDays(parseISO(targetIso), today)
}
