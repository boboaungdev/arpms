import { z } from "zod"

import { isValidIsoDate } from "@/lib/format/date"

export const moveInTenancySchema = z.object({
  unitId: z.string().min(1, "Unit is required."),
  tenantNamesRaw: z.string().min(2, "Enter tenant name(s)."),
  startDate: z.string().refine(isValidIsoDate, "Valid move-in date required."),
  weeklyRentMajor: z.coerce.number().positive("Weekly rent must be positive."),
  billingCadence: z.enum(["weekly", "four_weekly", "pcm"]),
  openingBalanceMajor: z.coerce.number().default(0),
  depositMajor: z.coerce.number().min(0).default(0),
  depositHolder: z.string().optional(),
  paymentSource: z.enum(["tenant", "housing_benefit", "mixed"]),
  notes: z.string().optional(),
})

export const updateTenancySchema = z.object({
  tenancyId: z.string().min(1, "Tenancy ID is required."),
  tenantNamesRaw: z.string().min(2, "Tenant name(s) are required."),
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
  weeklyRentMajor: z.coerce.number().positive().optional(),
  billingCadence: z.enum(["weekly", "four_weekly", "pcm"]).optional(),
  paymentSource: z.enum(["tenant", "housing_benefit", "mixed"]).optional(),
  depositMajor: z.coerce.number().min(0).optional(),
  depositHolder: z.string().optional(),
  notes: z.string().optional(),
})

export const vacateUnitSchema = z.object({
  tenancyId: z.string().min(1, "Tenancy ID is required."),
  leaveDateIso: z.string().refine(isValidIsoDate, "Valid checkout date required."),
})

export const deleteTenancySchema = z.object({
  tenancyId: z.string().min(1, "Tenancy ID is required."),
})

export type MoveInTenancyInput = z.infer<typeof moveInTenancySchema>
export type UpdateTenancyInput = z.infer<typeof updateTenancySchema>
