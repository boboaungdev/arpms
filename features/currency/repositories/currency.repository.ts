import { cookies } from "next/headers"

import { getDb } from "@/lib/db"
import { fxRates } from "@/lib/db/schemas"
import { DEFAULT_CURRENCY, isSupportedCurrency } from "@/lib/format/money"
import { getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type {
  CurrencyCode,
  CurrencyContext,
  FxRates,
} from "@/features/currency/types"

export const CURRENCY_COOKIE_NAME = "app_currency"

export async function getFxRates(): Promise<FxRates> {
  const db = getDb()
  if (!db) return { ...getMockDb().fxRates }

  const rows = await db.select().from(fxRates)
  const rates: FxRates = { ...getMockDb().fxRates }
  for (const r of rows) {
    if (
      r.code === "GBP" ||
      r.code === "USD" ||
      r.code === "THB" ||
      r.code === "EUR"
    ) {
      rates[r.code] = r.ratePerGbp
    }
  }
  return rates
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
  const db = getDb()
  if (!db) {
    return mutateMockDb((mock) => {
      if (nextRates.USD && nextRates.USD > 0) mock.fxRates.USD = nextRates.USD
      if (nextRates.THB && nextRates.THB > 0) mock.fxRates.THB = nextRates.THB
      if (nextRates.EUR && nextRates.EUR > 0) mock.fxRates.EUR = nextRates.EUR
      mock.fxRates.GBP = 1
      return { ...mock.fxRates }
    })
  }

  const current = await getFxRates()
  const merged: FxRates = {
    GBP: 1,
    USD: nextRates.USD && nextRates.USD > 0 ? nextRates.USD : current.USD,
    THB: nextRates.THB && nextRates.THB > 0 ? nextRates.THB : current.THB,
    EUR: nextRates.EUR && nextRates.EUR > 0 ? nextRates.EUR : current.EUR,
  }

  await db.transaction(async (tx) => {
    for (const [code, ratePerGbp] of Object.entries(merged)) {
      await tx
        .insert(fxRates)
        .values({ code, ratePerGbp })
        .onConflictDoUpdate({
          target: fxRates.code,
          set: { ratePerGbp },
        })
    }
  })

  return merged
}
