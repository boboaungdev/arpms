import { z } from "zod"

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

export const createBusinessSchema = z.object({
  code: z.string().trim().min(2, "Business code is required").max(16),
  name: z.string().trim().min(2, "Business name is required").max(80),
  category: z.string().trim().min(2, "Category is required").max(60),
  roomId: z.string().min(1, "Please select an available room"),
  openDate: z
    .string()
    .regex(isoDateRegex, "Open date must be YYYY-MM-DD format"),
  status: z.enum(["active", "pre_launch", "paused"]).default("active"),
  taxRatePercent: z.coerce.number().min(0).max(100).default(20),
  managerName: z.string().trim().min(2, "Manager name is required").max(60),
  description: z.string().trim().max(300).default(""),
})

export const updateBusinessSchema = createBusinessSchema.extend({
  id: z.string().min(1),
})
