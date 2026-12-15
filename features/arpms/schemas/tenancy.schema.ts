import { z } from "zod"

import { isNotFutureIsoDate, isValidIsoDate } from "@/lib/format/date"

export const moveInTenancySchema = z
  .object({
    unitId: z.string().trim().min(1, "Unit is required.").max(128),
    tenantNamesRaw: z.string().trim().min(2, "Enter tenant name(s).").max(200),
    startDate: z
      .string()
      .refine(isValidIsoDate, "Valid move-in date required.")
      .refine(isNotFutureIsoDate, "Future move-in dates are not allowed."),
    monthlyRentMajor: z.coerce
      .number()
      .finite("Invalid monthly rent.")
      .positive("Monthly rent must be positive.")
      .max(10_000_000)
      .optional(),
    weeklyRentMajor: z.coerce
      .number()
      .finite("Invalid weekly rent.")
      .positive("Weekly rent must be positive.")
      .max(10_000_000)
      .optional(),
    billingCadence: z.enum(["weekly", "four_weekly", "pcm"]).default("pcm"),
    openingBalanceMajor: z.coerce
      .number()
      .finite()
      .min(-10_000_000)
      .max(10_000_000)
      .default(0),
    depositMajor: z.coerce.number().finite().min(0).max(10_000_000).default(0),
    depositHolder: z.string().trim().max(140).optional(),
    paymentSource: z.enum(["tenant", "housing_benefit", "mixed"]),
    notes: z.string().trim().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.monthlyRentMajor === undefined &&
      data.weeklyRentMajor === undefined
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a monthly rent amount greater than 0.",
        path: ["monthlyRentMajor"],
      })
    }
  })

export const updateTenancySchema = z.object({
  tenancyId: z.string().trim().min(1, "Tenancy ID is required.").max(128),
  tenantNamesRaw: z
    .string()
    .trim()
    .min(2, "Tenant name(s) are required.")
    .max(200),
  status: z.enum(["active", "notice_given", "ended"]),
  startDate: z
    .string()
    .optional()
    .refine((v) => !v || isValidIsoDate(v), "Invalid move-in date."),
  noticeLeaveDate: z
    .string()
    .optional()
    .refine((v) => !v || isValidIsoDate(v), "Invalid notice leave date."),
  endDate: z
    .string()
    .optional()
    .refine((v) => !v || isValidIsoDate(v), "Invalid end date."),
  monthlyRentMajor: z.coerce
    .number()
    .finite()
    .positive()
    .max(10_000_000)
    .optional(),
  weeklyRentMajor: z.coerce
    .number()
    .finite()
    .positive()
    .max(10_000_000)
    .optional(),
  billingCadence: z.enum(["weekly", "four_weekly", "pcm"]).optional(),
  paymentSource: z.enum(["tenant", "housing_benefit", "mixed"]).optional(),
  depositMajor: z.coerce.number().finite().min(0).max(10_000_000).optional(),
  depositHolder: z.string().trim().max(140).optional(),
  notes: z.string().trim().max(2000).optional(),
})

export const vacateUnitSchema = z.object({
  tenancyId: z.string().trim().min(1, "Tenancy ID is required.").max(128),
  leaveDateIso: z
    .string()
    .refine(isValidIsoDate, "Valid checkout date required."),
})

export const deleteTenancySchema = z.object({
  tenancyId: z.string().trim().min(1, "Tenancy ID is required.").max(128),
})

export type MoveInTenancyInput = z.infer<typeof moveInTenancySchema>
export type UpdateTenancyInput = z.infer<typeof updateTenancySchema>
