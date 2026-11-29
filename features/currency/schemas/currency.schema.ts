import { z } from "zod"

export const fxRatesSchema = z.object({
  USD: z.coerce.number().positive("USD rate must be positive"),
  THB: z.coerce.number().positive("THB rate must be positive"),
  EUR: z.coerce.number().positive("EUR rate must be positive"),
})

export const setCurrencySchema = z.object({
  currency: z.enum(["GBP", "USD", "THB", "EUR"]),
})

export type FxRatesInput = z.infer<typeof fxRatesSchema>
