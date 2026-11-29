import { resetPortfolioDatabase } from "@/features/arpms/repositories"
import { updateFxRates } from "@/features/currency/repositories"
import type { FxRatesInput } from "@/features/currency/schemas"

export async function saveFxRatesService(input: FxRatesInput) {
  await updateFxRates(input)
  return { ok: true, message: "Exchange rates updated." }
}

export async function resetPortfolioSeedService() {
  await resetPortfolioDatabase()
  return {
    ok: true,
    message: "Restored initial 24-unit FY 2020–21 ARPMS portfolio seed.",
  }
}
