import { z } from "zod"

import { isValidIsoDate } from "@/lib/format/date"

export const createComplianceRecordSchema = z.object({
  propertyId: z.string().min(1, "Property is required."),
  unitId: z.string().optional(),
  certType: z.enum([
    "epc",
    "gas_safety",
    "eicr",
    "fire_insurance",
    "buildings_insurance",
    "deposit_protection",
    "hmo_license",
  ]),
  title: z.string().min(2, "Title is required."),
  providerName: z.string().min(2, "Provider is required."),
  referenceNumber: z.string().min(2, "Reference is required."),
  issueDate: z.string().refine(isValidIsoDate, "Valid issue date required."),
  expiryDate: z.string().refine(isValidIsoDate, "Valid expiry date required."),
  costMajor: z.coerce.number().min(0).default(0),
  actionRequired: z.boolean().optional(),
  notes: z.string().optional(),
})

export const markComplianceRenewedSchema = z.object({
  recordId: z.string().min(1, "Certificate ID is required."),
  newExpiryDate: z
    .string()
    .refine(isValidIsoDate, "Invalid renewal expiry date."),
})

export const createOperationalEntrySchema = z.object({
  propertyId: z.string().min(1, "Property is required."),
  unitId: z.string().optional(),
  entryDate: z.string().refine(isValidIsoDate, "Valid date required."),
  kind: z.enum(["expense", "note", "claim"]),
  category: z.enum([
    "repairs",
    "compliance",
    "insurance",
    "utilities",
    "management_fee",
    "legal_police",
    "handover_note",
    "general",
  ]),
  title: z.string().min(2, "Title is required."),
  amountMajor: z.coerce.number().min(0).default(0),
  referenceNo: z.string().optional(),
  holderOrVendor: z.string().optional(),
  notes: z.string().optional(),
})

export type CreateComplianceRecordInput = z.infer<
  typeof createComplianceRecordSchema
>
export type CreateOperationalEntryInput = z.infer<
  typeof createOperationalEntrySchema
>
