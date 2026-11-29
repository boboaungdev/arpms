"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { z } from "zod"

import { isSupportedCurrency } from "@/lib/format/money"
import { resetMockDb } from "@/lib/mock-db/store"
import { CURRENCY_COOKIE_NAME, updateFxRates } from "./repository"

const fxSchema = z.object({
  USD: z.coerce.number().positive("USD rate must be positive"),
  THB: z.coerce.number().positive("THB rate must be positive"),
  EUR: z.coerce.number().positive("EUR rate must be positive"),
})

export async function setActiveCurrencyAction(currency: string) {
  if (!isSupportedCurrency(currency)) {
    return { ok: false, error: "Unsupported currency" }
  }
  const cookieStore = await cookies()
  cookieStore.set(CURRENCY_COOKIE_NAME, currency, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  })
  revalidatePath("/", "layout")
  return { ok: true, currency }
}

export async function updateFxRatesAction(
  _prevState: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = fxSchema.safeParse({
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

  await updateFxRates(parsed.data)
  revalidatePath("/", "layout")
  return { ok: true, message: "Exchange rates updated in memory." }
}

export async function resetDemoDataAction() {
  resetMockDb()
  revalidatePath("/", "layout")
  return { ok: true, message: "Mock database restored to initial 5-business seed." }
}
