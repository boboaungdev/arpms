import { z } from "zod"

export const createPropertySchema = z.object({
  name: z.string().min(2, "Property name is required."),
  street: z.string().min(2, "Street address is required."),
  city: z.string().min(2, "City is required."),
  postcode: z.string().min(2, "Postcode is required."),
  notes: z.string().optional(),
})

export const createUnitSchema = z.object({
  propertyId: z.string().min(1, "Select a property."),
  unitLabel: z.string().min(1, "Unit label is required (e.g. Flat 1)."),
  unitType: z.enum(["flat", "shop"]),
  floor: z.string().min(1, "Floor is required."),
  weeklyRentMajor: z.coerce.number().positive("Weekly rent must be positive."),
  notes: z.string().optional(),
})

export type CreatePropertyInput = z.infer<typeof createPropertySchema>
export type CreateUnitInput = z.infer<typeof createUnitSchema>
