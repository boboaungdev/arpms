import { z } from "zod"

export const createPropertySchema = z.object({
  name: z.string().trim().min(2, "Property name is required.").max(120),
  street: z.string().trim().min(2, "Street address is required.").max(200),
  city: z.string().trim().min(2, "City is required.").max(80),
  postcode: z.string().trim().min(2, "Postcode is required.").max(24),
  mortgageLender: z.string().trim().max(120).optional(),
  mortgageAmountMajor: z.coerce
    .number()
    .finite("Invalid mortgage amount.")
    .min(0, "Mortgage amount cannot be negative.")
    .max(50_000_000, "Amount exceeds safe limit.")
    .optional(),
  mortgageTerm: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(2000).optional(),
})

export const updatePropertySchema = createPropertySchema.extend({
  propertyId: z.string().trim().min(1, "Property ID is required.").max(128),
  code: z
    .string()
    .trim()
    .min(2, "Property code is required.")
    .max(24)
    .optional(),
})

export const deletePropertySchema = z.object({
  propertyId: z.string().trim().min(1, "Property ID is required.").max(128),
})

const unitBaseSchema = z.object({
  propertyId: z.string().trim().min(1, "Select a property.").max(128),
  unitLabel: z
    .string()
    .trim()
    .min(1, "Unit label is required (e.g. Flat 1).")
    .max(120),
  unitType: z.enum(["flat", "shop"]),
  floor: z.string().trim().min(1, "Floor is required.").max(80),
  monthlyRentMajor: z.coerce
    .number()
    .finite("Invalid monthly rent.")
    .positive("Monthly rent must be positive.")
    .max(10_000_000, "Amount exceeds safe limit.")
    .optional(),
  weeklyRentMajor: z.coerce
    .number()
    .finite("Invalid weekly rent.")
    .positive("Weekly rent must be positive.")
    .max(10_000_000, "Amount exceeds safe limit.")
    .optional(),
  notes: z.string().trim().max(2000).optional(),
})

function validateUnitRent(
  data: z.infer<typeof unitBaseSchema>,
  ctx: z.RefinementCtx
) {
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
}

export const createUnitSchema = unitBaseSchema.superRefine(validateUnitRent)

export const updateUnitSchema = unitBaseSchema
  .extend({
    unitId: z.string().trim().min(1, "Unit ID is required.").max(128),
  })
  .superRefine(validateUnitRent)

export const deleteUnitSchema = z.object({
  unitId: z.string().trim().min(1, "Unit ID is required.").max(128),
})

export type CreatePropertyInput = z.infer<typeof createPropertySchema>
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>
export type CreateUnitInput = z.infer<typeof createUnitSchema>
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>
