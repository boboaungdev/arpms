import { z } from "zod"

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

export const ledgerEntryInputSchema = z
  .object({
    businessId: z.string().min(1, "Business is required"),
    entryDate: z
      .string()
      .regex(isoDateRegex, "Entry date must be YYYY-MM-DD format"),
    entryKind: z.enum(["income", "expense", "note"]),
    categoryId: z.string().min(1, "Category is required"),
    title: z.string().trim().min(2, "Title / description is required").max(120),
    amountMajor: z.coerce.number().min(0, "Amount cannot be negative").default(0),
    noteText: z.string().trim().max(1000).default(""),
    staffName: z.string().trim().max(80).optional(),
    staffRole: z.string().trim().max(80).optional(),
    periodStart: z.string().trim().max(20).optional(),
    periodEnd: z.string().trim().max(20).optional(),
    paymentMethod: z
      .enum(["cash", "card", "bank_transfer", "direct_debit"])
      .optional(),
    referenceNo: z.string().trim().max(60).optional(),
    vendorOrSource: z.string().trim().max(80).optional(),
    policyNumber: z.string().trim().max(60).optional(),
    providerName: z.string().trim().max(80).optional(),
    expiryDate: z.string().trim().max(20).optional(),
    noteTag: z
      .enum([
        "daily_summary",
        "inspection",
        "landlord_memo",
        "incident",
        "staff_notice",
      ])
      .optional(),
  })
  .superRefine((val, ctx) => {
    if (val.entryKind !== "note" && val.amountMajor <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Amount must be greater than 0 for income or expense entries.",
        path: ["amountMajor"],
      })
    }
  })

export const updateLedgerEntrySchema = ledgerEntryInputSchema.and(
  z.object({ id: z.string().min(1) })
)
