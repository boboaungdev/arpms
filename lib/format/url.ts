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
