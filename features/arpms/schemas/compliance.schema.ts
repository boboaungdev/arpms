import { z } from "zod"

import { isNotFutureIsoDate, isValidIsoDate } from "@/lib/format/date"

export const OPERATIONAL_KIND_VALUES = [
  "income",
  "expense",
  "tax",
  "note",
  "claim",
] as const

export const OPERATIONAL_CATEGORY_VALUES = [
  "rent",
  "service_charge",
  "parking_storage",
  "deposit_retained",
  "other_income",
  "directors_loan",
  "utility_in",
  "misc_income",
  "repairs",
  "maintenance",
  "cleaning_gardening",
  "furnishings",
  "compliance",
  "insurance",
  "utilities",
  "mortgage_finance",
  "management_fee",
  "accounting_admin",
  "legal_police",
  "business_tax",
  "bank_expenses",
  "misc_expenses",
  "directors_loan_repaid",
  "corporation_tax",
  "income_tax",
  "council_tax",
  "property_tax",
  "vat",
  "other_tax",
  "handover_note",
  "general",
] as const

export const PAYMENT_METHOD_VALUES = [
  "bank_transfer",
  "standing_order",
  "housing_benefit",
  "cash",
  "card",
  "agency",
] as const

export const createComplianceRecordSchema = z.object({
  propertyId: z.string().trim().min(1, "Property is required.").max(128),
  unitId: z.string().trim().max(128).optional(),
  certType: z.enum([
    "epc",
    "gas_safety",
    "eicr",
    "fire_insurance",
    "buildings_insurance",
    "deposit_protection",
    "hmo_license",
    "property_report",
    "fire_cert",
    "emergency_lighting",
  ]),
  title: z.string().trim().min(2, "Title is required.").max(140),
  providerName: z.string().trim().min(2, "Provider is required.").max(140),
  referenceNumber: z.string().trim().min(2, "Reference is required.").max(120),
  issueDate: z.string().refine(isValidIsoDate, "Valid issue date required."),
  expiryDate: z.string().refine(isValidIsoDate, "Valid expiry date required."),
  costMajor: z.coerce
    .number()
    .finite("Invalid cost amount.")
    .min(0, "Cost cannot be negative.")
    .max(10_000_000, "Amount exceeds safe limit.")
    .default(0),
  actionRequired: z.boolean().optional(),
  notes: z.string().trim().max(2000).optional(),
})

export const updateComplianceRecordSchema = createComplianceRecordSchema.extend(
  {
    recordId: z.string().trim().min(1, "Certificate ID is required.").max(128),
  }
)

export const markComplianceRenewedSchema = z.object({
  recordId: z.string().trim().min(1, "Certificate ID is required.").max(128),
  newExpiryDate: z
    .string()
    .refine(isValidIsoDate, "Invalid renewal expiry date."),
})

export const deleteComplianceRecordSchema = z.object({
  recordId: z.string().trim().min(1, "Record ID is required.").max(128),
})

const operationalEntryBaseSchema = z.object({
  propertyId: z.string().trim().max(128).optional(),
  unitId: z.string().trim().max(128).optional(),
  entryDate: z
    .string()
    .refine(isValidIsoDate, "Valid entry date required.")
    .refine(isNotFutureIsoDate, "Future dates are not allowed."),
  kind: z.enum(OPERATIONAL_KIND_VALUES),
  category: z.enum(OPERATIONAL_CATEGORY_VALUES),
  title: z.string().trim().min(1, "Title is required.").max(160),
  amountMajor: z.coerce
    .number()
    .finite("Invalid amount.")
    .min(0, "Amount cannot be negative.")
    .max(10_000_000, "Amount exceeds safe limit.")
    .default(0),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES).default("bank_transfer"),
  referenceNo: z.string().trim().max(120).optional(),
  holderOrVendor: z.string().trim().max(140).optional(),
  notes: z.string().trim().max(2000).optional(),
})

function validateFinancialAmount(
  data: z.infer<typeof operationalEntryBaseSchema>,
  ctx: z.RefinementCtx
) {
  if (
    (data.kind === "income" ||
      data.kind === "expense" ||
      data.kind === "tax") &&
    data.amountMajor <= 0
  ) {
    ctx.addIssue({
      code: "custom",
      message: `Enter an amount greater than 0 for ${data.kind} entries.`,
      path: ["amountMajor"],
    })
  }
}

export const createOperationalEntrySchema =
  operationalEntryBaseSchema.superRefine(validateFinancialAmount)

export const updateOperationalEntrySchema = operationalEntryBaseSchema
  .extend({
    entryId: z.string().trim().min(1, "Entry ID is required.").max(128),
  })
  .superRefine(validateFinancialAmount)

export const deleteOperationalEntrySchema = z.object({
  entryId: z.string().trim().min(1, "Entry ID is required.").max(128),
})

export type CreateComplianceRecordInput = z.infer<
  typeof createComplianceRecordSchema
>
export type UpdateComplianceRecordInput = z.infer<
  typeof updateComplianceRecordSchema
>
export type CreateOperationalEntryInput = z.infer<
  typeof createOperationalEntrySchema
>
export type UpdateOperationalEntryInput = z.infer<
  typeof updateOperationalEntrySchema
>
