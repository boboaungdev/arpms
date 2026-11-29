import { z } from "zod"

import { isValidIsoDate } from "@/lib/format/date"

export const recordRentPaymentSchema = z.object({
  taxYearId: z.string().min(1, "Tax year is required."),
  unitId: z.string().min(1, "Select a rental unit."),
  paymentDate: z.string().refine(isValidIsoDate, "Enter a valid payment date."),
  weekCommencing: z.string().optional(),
  amountMajor: z.coerce
    .number()
    .positive("Payment amount must be greater than 0."),
  paymentMethod: z.enum([
    "bank_transfer",
    "standing_order",
    "housing_benefit",
    "cash",
    "card",
    "agency",
  ]),
  payerType: z.enum(["tenant", "benefit_authority", "agent"]),
  referenceNo: z.string().optional(),
  notes: z.string().optional(),
})

export const deleteRentPaymentSchema = z.object({
  paymentId: z.string().min(1, "Payment ID is required."),
})

export type RecordRentPaymentInput = z.infer<typeof recordRentPaymentSchema>
