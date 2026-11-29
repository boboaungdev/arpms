import { cookies } from "next/headers"

import { DEFAULT_CURRENCY, isSupportedCurrency } from "@/lib/format/money"
import { getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { CurrencyCode, CurrencyContext, FxRates } from "./types"

export const CURRENCY_COOKIE_NAME = "app_currency"

export async function getFxRates(): Promise<FxRates> {
  return { ...getMockDb().fxRates }
}

export async function getCurrencyContext(
  overrideCurrency?: string | null
): Promise<CurrencyContext> {
  const cookieStore = await cookies()
  const cookieVal = cookieStore.get(CURRENCY_COOKIE_NAME)?.value

  let activeCurrency: CurrencyCode = DEFAULT_CURRENCY
  if (isSupportedCurrency(overrideCurrency)) {
    activeCurrency = overrideCurrency
  } else if (isSupportedCurrency(cookieVal)) {
    activeCurrency = cookieVal
  }

  return {
    activeCurrency,
    fxRates: await getFxRates(),
  }
}

export async function updateFxRates(
  nextRates: Partial<Record<CurrencyCode, number>>
): Promise<FxRates> {
  return mutateMockDb((db) => {
    if (nextRates.USD && nextRates.USD > 0) db.fxRates.USD = nextRates.USD
    if (nextRates.THB && nextRates.THB > 0) db.fxRates.THB = nextRates.THB
    if (nextRates.EUR && nextRates.EUR > 0) db.fxRates.EUR = nextRates.EUR
    db.fxRates.GBP = 1
    return { ...db.fxRates }
  })
}
