"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"

import { CURRENCY_COOKIE_NAME } from "@/features/currency/repositories"
import { fxRatesSchema, setCurrencySchema } from "@/features/currency/schemas"
import {
  resetPortfolioSeedService,
  saveFxRatesService,
} from "@/features/currency/services"

export async function setActiveCurrencyAction(currency: string) {
  const parsed = setCurrencySchema.safeParse({ currency })
  if (!parsed.success) {
    return { ok: false, error: "Unsupported currency" }
  }
  const cookieStore = await cookies()
  cookieStore.set(CURRENCY_COOKIE_NAME, parsed.data.currency, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  })
  revalidatePath("/", "layout")
  return { ok: true, currency: parsed.data.currency }
}

export async function updateFxRatesAction(
  _prevState: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = fxRatesSchema.safeParse({
    USD: formData.get("USD"),
    THB: formData.get("THB"),
    EUR: formData.get("EUR"),
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid exchange rate values",
    }
  }

  const res = await saveFxRatesService(parsed.data)
  revalidatePath("/", "layout")
  return res
}

export async function resetDemoDataAction() {
  const res = await resetPortfolioSeedService()
  revalidatePath("/", "layout")
  return res
}
