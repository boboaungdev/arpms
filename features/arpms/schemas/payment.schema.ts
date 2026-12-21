import { z } from "zod"

import { isNotFutureIsoDate, isValidIsoDate } from "@/lib/format/date"

const rentPaymentBaseSchema = z.object({
  taxYearId: z.string().trim().max(128).optional(),
  unitId: z.string().trim().min(1, "Select a flat.").max(128),
  paymentDate: z
    .string()
    .refine(isValidIsoDate, "Enter a valid date.")
    .refine(isNotFutureIsoDate, "Future dates are not allowed."),
  weekCommencing: z.string().trim().max(32).optional(),
  amountMajor: z.coerce
    .number()
    .finite("Invalid payment amount.")
    .positive("Amount must be greater than 0.")
    .max(10_000_000, "Amount exceeds safe limit."),
  commissionMajor: z.coerce
    .number()
    .finite("Invalid commission amount.")
    .min(0, "Commission cannot be negative.")
    .max(10_000_000, "Amount exceeds safe limit.")
    .optional(),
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

function validateRentPaymentAmounts(
  data: z.infer<typeof rentPaymentBaseSchema>,
  ctx: z.RefinementCtx
) {
  if (
    data.commissionMajor !== undefined &&
    data.commissionMajor > data.amountMajor
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Commission cannot exceed amount.",
      path: ["commissionMajor"],
    })
  }
  if (data.netMajor !== undefined && data.netMajor > data.amountMajor) {
    ctx.addIssue({
      code: "custom",
      message: "Nett cannot exceed amount.",
      path: ["netMajor"],
    })
  }
}

export const recordRentPaymentSchema = rentPaymentBaseSchema.superRefine(
  validateRentPaymentAmounts
)

export const updateRentPaymentSchema = rentPaymentBaseSchema
  .extend({
    paymentId: z.string().trim().min(1, "Payment ID is required.").max(128),
  })
  .superRefine(validateRentPaymentAmounts)

export const deleteRentPaymentSchema = z.object({
  paymentId: z.string().trim().min(1, "Payment ID is required.").max(128),
})

export type RecordRentPaymentInput = z.infer<typeof recordRentPaymentSchema>
export type UpdateRentPaymentInput = z.infer<typeof updateRentPaymentSchema>
