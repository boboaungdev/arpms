import { z } from "zod"

export const createAddressSchema = z.object({
  label: z.string().trim().min(2, "Address label is required").max(80),
  street: z.string().trim().min(2, "Street is required").max(120),
  city: z.string().trim().min(2, "City is required").max(60),
  postcode: z.string().trim().min(2, "Postcode is required").max(20),
  country: z.string().trim().min(2).max(60).default("United Kingdom"),
})

export const createBuildingSchema = z.object({
  addressId: z.string().min(1, "Address is required"),
  name: z.string().trim().min(2, "Building name is required").max(80),
  code: z.string().trim().min(2, "Code is required").max(16),
  floors: z.coerce.number().int().min(1).max(100).default(1),
})

export const roomSchema = z.object({
  buildingId: z.string().min(1, "Building is required"),
  roomNumber: z.string().trim().min(1, "Room label is required").max(40),
  floor: z.string().trim().min(1, "Floor is required").max(40),
  areaSqm: z.coerce.number().positive().max(10000).default(50),
  monthlyRentMajor: z.coerce.number().min(0, "Monthly rent cannot be negative"),
})

export const updateRoomSchema = roomSchema.extend({
  id: z.string().min(1),
})
