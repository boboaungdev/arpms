"use server"

import { revalidatePath } from "next/cache"

import { convertMinorToGbp, parseMajorToMinor } from "@/lib/format/money"
import { getCurrencyContext } from "@/features/currency/repository"
import {
  createAddress,
  createBuilding,
  createRoom,
  deleteAddress,
  deleteBuilding,
  deleteRoom,
  updateRoom,
} from "./repository"
import {
  createAddressSchema,
  createBuildingSchema,
  roomSchema,
  updateRoomSchema,
} from "./validation"

export async function createAddressAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = createAddressSchema.safeParse({
    label: formData.get("label"),
    street: formData.get("street"),
    city: formData.get("city"),
    postcode: formData.get("postcode"),
    country: formData.get("country") || "United Kingdom",
  })
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message }
  }
  await createAddress(parsed.data)
  revalidatePath("/", "layout")
  return { ok: true, message: `Added address "${parsed.data.label}".` }
}

export async function deleteAddressAction(id: string) {
  const res = await deleteAddress(id)
  if (!res.deleted) return { ok: false, message: res.reason }
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function createBuildingAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = createBuildingSchema.safeParse({
    addressId: formData.get("addressId"),
    name: formData.get("name"),
    code: formData.get("code"),
    floors: formData.get("floors") || 1,
  })
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message }
  }
  await createBuilding(parsed.data)
  revalidatePath("/", "layout")
  return { ok: true, message: `Added building "${parsed.data.name}".` }
}

export async function deleteBuildingAction(id: string) {
  const res = await deleteBuilding(id)
  if (!res.deleted) return { ok: false, message: res.reason }
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function createRoomAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = roomSchema.safeParse({
    buildingId: formData.get("buildingId"),
    roomNumber: formData.get("roomNumber"),
    floor: formData.get("floor"),
    areaSqm: formData.get("areaSqm") || 50,
    monthlyRentMajor: formData.get("monthlyRentMajor") || 0,
  })
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message }
  }
  const { activeCurrency, fxRates } = await getCurrencyContext()
  const minorInput = parseMajorToMinor(parsed.data.monthlyRentMajor)
  const monthlyRentMinorGbp = convertMinorToGbp(
    minorInput,
    activeCurrency,
    fxRates
  )

  await createRoom({
    buildingId: parsed.data.buildingId,
    roomNumber: parsed.data.roomNumber,
    floor: parsed.data.floor,
    areaSqm: parsed.data.areaSqm,
    monthlyRentMinorGbp,
  })
  revalidatePath("/", "layout")
  return { ok: true, message: `Added ${parsed.data.roomNumber}.` }
}

export async function updateRoomAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = updateRoomSchema.safeParse({
    id: formData.get("id"),
    buildingId: formData.get("buildingId"),
    roomNumber: formData.get("roomNumber"),
    floor: formData.get("floor"),
    areaSqm: formData.get("areaSqm") || 50,
    monthlyRentMajor: formData.get("monthlyRentMajor") || 0,
  })
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message }
  }
  const { activeCurrency, fxRates } = await getCurrencyContext()
  const minorInput = parseMajorToMinor(parsed.data.monthlyRentMajor)
  const monthlyRentMinorGbp = convertMinorToGbp(
    minorInput,
    activeCurrency,
    fxRates
  )

  await updateRoom(parsed.data.id, {
    buildingId: parsed.data.buildingId,
    roomNumber: parsed.data.roomNumber,
    floor: parsed.data.floor,
    areaSqm: parsed.data.areaSqm,
    monthlyRentMinorGbp,
  })
  revalidatePath("/", "layout")
  return { ok: true, message: `Updated ${parsed.data.roomNumber}.` }
}

export async function deleteRoomAction(id: string) {
  const res = await deleteRoom(id)
  if (!res.deleted) return { ok: false, message: res.reason }
  revalidatePath("/", "layout")
  return { ok: true }
}
