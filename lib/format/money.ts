import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"

export const DEFAULT_CURRENCY: CurrencyCode = "GBP"

export const CURRENCY_META: Record<
  CurrencyCode,
  {
    code: CurrencyCode
    symbol: string
    label: string
    locale: string
  }
> = {
  GBP: { code: "GBP", symbol: "£", label: "British Pound", locale: "en-GB" },
  USD: { code: "USD", symbol: "$", label: "US Dollar", locale: "en-US" },
  THB: { code: "THB", symbol: "฿", label: "Thai Baht", locale: "th-TH" },
  EUR: { code: "EUR", symbol: "€", label: "Euro", locale: "en-IE" },
}

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ["GBP", "USD", "THB", "EUR"]

export function isSupportedCurrency(value?: string | null): value is CurrencyCode {
  return (
    value === "GBP" || value === "USD" || value === "THB" || value === "EUR"
  )
}

export function convertMinorFromGbp(
  amountMinorGbp: number,
  targetCurrency: CurrencyCode,
  fxRates: FxRates
): number {
  const rate = fxRates[targetCurrency] ?? 1
  return Math.round(amountMinorGbp * rate)
}

export function convertMinorToGbp(
  amountMinorInCurrency: number,
  sourceCurrency: CurrencyCode,
  fxRates: FxRates
): number {
  const rate = fxRates[sourceCurrency] ?? 1
  if (rate <= 0) return amountMinorInCurrency
  return Math.round(amountMinorInCurrency / rate)
}

export function formatMoneyFromGbp(
  amountMinorGbp: number,
  currency: CurrencyCode,
  fxRates: FxRates,
  options?: { compact?: boolean; signed?: boolean }
): string {
  const convertedMinor = convertMinorFromGbp(amountMinorGbp, currency, fxRates)
  const majorValue = convertedMinor / 100
  const meta = CURRENCY_META[currency]

  if (options?.compact && Math.abs(majorValue) >= 1000) {
    const formattedCompact = new Intl.NumberFormat(meta.locale, {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(majorValue)
    return options.signed && majorValue > 0
      ? `+${formattedCompact}`
      : formattedCompact
  }

  const formatted = new Intl.NumberFormat(meta.locale, {
    style: "currency",
    currency,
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

export function formatMajorInput(
  amountMinorGbp: number,
  currency: CurrencyCode,
  fxRates: FxRates
): string {
  const convertedMinor = convertMinorFromGbp(amountMinorGbp, currency, fxRates)
  return (convertedMinor / 100).toFixed(2)
}
