import { z } from "zod"

import { isValidIsoDate } from "@/lib/format/date"

export const recordRentPaymentSchema = z.object({
  taxYearId: z.string().trim().max(128).optional(),
  unitId: z.string().trim().min(1, "Select a rental unit.").max(128),
  paymentDate: z.string().refine(isValidIsoDate, "Enter a valid payment date."),
  weekCommencing: z.string().trim().max(32).optional(),
  amountMajor: z.coerce
    .number()
    .finite("Invalid payment amount.")
    .positive("Payment amount must be greater than 0.")
    .max(10_000_000, "Amount exceeds safe limit."),
  commissionMajor: z.coerce
    .number()
    .finite("Invalid commission amount.")
    .min(0, "Commission cannot be negative.")
    .max(10_000_000, "Amount exceeds safe limit.")
    .default(0),
  netMajor: z.coerce
    .number()
    .finite("Invalid nett amount.")
    .min(0, "Nett amount cannot be negative.")
    .max(10_000_000, "Amount exceeds safe limit.")
    .optional(),
  paymentMethod: z.enum([
    "bank_transfer",
    "standing_order",
    "housing_benefit",
    "cash",
    "card",
    "agency",
  ]),
  payerType: z.enum(["tenant", "benefit_authority", "agent"]),
  referenceNo: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2000).optional(),
})

export const updateRentPaymentSchema = recordRentPaymentSchema.extend({
  paymentId: z.string().trim().min(1, "Payment ID is required.").max(128),
})

export const deleteRentPaymentSchema = z.object({
  paymentId: z.string().trim().min(1, "Payment ID is required.").max(128),
})

export type RecordRentPaymentInput = z.infer<typeof recordRentPaymentSchema>
export type UpdateRentPaymentInput = z.infer<typeof updateRentPaymentSchema>
