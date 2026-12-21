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

export const updateCompanyProfileSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters.")
    .max(120, "Company name is too long."),
  shortCode: z
    .string()
    .trim()
    .min(1, "Short monogram is required (e.g. 21C).")
    .max(6, "Short monogram cannot exceed 6 characters."),
  tagline: z
    .string()
    .trim()
    .max(120, "Tagline cannot exceed 120 characters.")
    .default("Property Management & Accounts"),
  registrationNumber: z
    .string()
    .trim()
    .max(80, "Registration / Tax number is too long.")
    .default(""),
  addressLine: z
    .string()
    .trim()
    .max(240, "Address cannot exceed 240 characters.")
    .default(""),
  phone: z.string().trim().max(50, "Phone number is too long.").default(""),
  email: z
    .string()
    .trim()
    .max(120, "Email is too long.")
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Enter a valid email address or leave blank."
    )
    .default(""),
  defaultApprovedBy: z
    .string()
    .trim()
    .min(1, "Default signatory is required (e.g. Director).")
    .max(80, "Signatory title is too long."),
})

export type UpdateCompanyProfileInput = z.infer<
  typeof updateCompanyProfileSchema
>

export const updateDefaultCommissionSchema = z.object({
  commissionPct: z.coerce
    .number()
    .finite("Invalid commission percentage.")
    .min(0, "Commission percentage cannot be negative.")
    .max(100, "Commission percentage cannot exceed 100%."),
})

export type UpdateDefaultCommissionInput = z.infer<
  typeof updateDefaultCommissionSchema
>
