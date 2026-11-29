import { z } from "zod"

export const rolloverNewTaxYearSchema = z.object({
  startYear: z.coerce
    .number()
    .int()
    .min(2018, "Start year must be 2018 or later.")
    .max(2035, "Start year must be 2035 or earlier."),
  initialWeeks: z.coerce.number().int().min(1).max(52).default(4),
})

export const importCsvDirectorySchema = z.object({
  csvText: z.string().min(5, "CSV content is required."),
  taxYearId: z.string().min(1, "Tax year ID is required."),
})
