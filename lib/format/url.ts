const SHARED_QUERY_KEYS = [
  "fy",
  "scope",
  "mode",
  "month",
  "week",
  "year",
  "from",
  "to",
] as const

export function pickConsoleNavQuery(
  params: Record<string, string | undefined> | URLSearchParams
): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {}
  if (params instanceof URLSearchParams) {
    for (const k of SHARED_QUERY_KEYS) {
      out[k] = params.get(k) ?? undefined
    }
    return out
  }
  for (const k of SHARED_QUERY_KEYS) {
    out[k] = params[k]
  }
  return out
}

export function buildConsoleHref(
  pathname: string,
  currentParams: Record<string, string | undefined>,
  overrides?: Record<string, string | undefined>
): string {
  const merged = new URLSearchParams()
  const next = { ...currentParams, ...overrides }
  for (const [key, value] of Object.entries(next)) {
    if (value !== undefined && value !== "") {
      merged.set(key, value)
    }
  }
  const qs = merged.toString()
  return qs ? `${pathname}?${qs}` : pathname
}
