import { z } from "zod"

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

export const createPolicySchema = z.object({
  businessId: z.string().min(1, "Business is required"),
  policyType: z
    .enum(["fire_insurance", "gov_permit", "public_liability"])
    .default("fire_insurance"),
  title: z.string().trim().min(2, "Policy title is required").max(100),
  providerName: z.string().trim().min(2, "Provider / authority is required").max(80),
  policyNumber: z.string().trim().min(2, "Policy / certificate number is required").max(50),
  startDate: z.string().regex(isoDateRegex, "Start date must be YYYY-MM-DD"),
  expiryDate: z.string().regex(isoDateRegex, "Expiry date must be YYYY-MM-DD"),
  premiumMajor: z.coerce.number().min(0).default(0),
  coverageMajor: z.coerce.number().min(0).default(0),
  notes: z.string().trim().max(400).default(""),
})

export const createStaffSchema = z.object({
  businessId: z.string().min(1, "Business is required"),
  fullName: z.string().trim().min(2, "Staff name is required").max(80),
  role: z.string().trim().min(2, "Role is required").max(60),
  monthlyBaseMajor: z.coerce.number().min(0, "Base salary cannot be negative"),
  startDate: z.string().regex(isoDateRegex, "Start date must be YYYY-MM-DD"),
})
