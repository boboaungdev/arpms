import { z } from "zod"

export const createCategorySchema = z.object({
  entryKind: z.enum(["income", "expense"]),
  name: z.string().trim().min(2, "Category name is required").max(50),
  behaviorKey: z
    .enum([
      "salary",
      "rent",
      "utilities",
      "tax",
      "fire_insurance",
      "supplies",
      "maintenance",
      "marketing",
      "general",
    ])
    .default("general"),
})

export const updateCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Category name is required").max(50),
})
