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
  csvText: z.string().min(5, "CSV content is required.").max(500_000),
  taxYearId: z.string().trim().min(1, "Tax year ID is required.").max(128),
})

export const updateBusinessTaxSettingsSchema = z.object({
  taxRatePct: z.coerce
    .number()
    .finite("Invalid tax percentage.")
    .min(0, "Tax rate cannot be negative.")
    .max(60, "Estimated tax rate cannot exceed 60%."),
  arrearsAlertThresholdWeeks: z.coerce
    .number()
    .int()
    .min(1, "Minimum threshold is 1 week.")
    .max(12, "Maximum threshold is 12 weeks."),
})

export type UpdateBusinessTaxSettingsInput = z.infer<
  typeof updateBusinessTaxSettingsSchema
>
