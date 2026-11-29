import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"

export type { CurrencyCode, FxRates }

export interface CurrencyContext {
  activeCurrency: CurrencyCode
  fxRates: FxRates
}
