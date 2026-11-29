export const GBP_CURRENCY_CODE = "GBP" as const
export const GBP_SYMBOL = "£" as const

export function formatMoneyFromGbp(
  amountMinorGbp: number,
  options?: { compact?: boolean; signed?: boolean }
): string {
  const majorValue = amountMinorGbp / 100

  if (options?.compact && Math.abs(majorValue) >= 1000) {
    const formattedCompact = new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(majorValue)
    return options.signed && majorValue > 0
      ? `+${formattedCompact}`
      : formattedCompact
  }

  const formatted = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(majorValue)

  if (options?.signed && majorValue > 0) {
    return `+${formatted}`
  }
  return formatted
}

export function parseMajorToMinor(input: string | number): number {
  const numeric = typeof input === "number" ? input : Number(input)
  if (!Number.isFinite(numeric)) return 0
  return Math.round(numeric * 100)
}

export function formatMajorInput(amountMinorGbp: number): string {
  return (amountMinorGbp / 100).toFixed(2)
}
