"use server"

import { revalidatePath } from "next/cache"

import {
  createBusiness,
  deleteBusiness,
  updateBusiness,
} from "./repository"
import { createBusinessSchema, updateBusinessSchema } from "./validation"

export async function createBusinessAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = createBusinessSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    category: formData.get("category"),
    roomId: formData.get("roomId"),
    openDate: formData.get("openDate"),
    status: formData.get("status") || "active",
    taxRatePercent: formData.get("taxRatePercent") ?? 20,
    managerName: formData.get("managerName"),
    description: formData.get("description") || "",
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid business input.",
    }
  }

  const result = await createBusiness({
    code: parsed.data.code.toUpperCase(),
    name: parsed.data.name,
    category: parsed.data.category,
    roomId: parsed.data.roomId,
    openDate: parsed.data.openDate,
    status: parsed.data.status,
    baseCurrency: "GBP",
    taxRateBps: Math.round(parsed.data.taxRatePercent * 100),
    managerName: parsed.data.managerName,
    description: parsed.data.description,
  })

  if (result.error) {
    return { ok: false, message: result.error }
  }

  revalidatePath("/", "layout")
  return { ok: true, message: `Created business "${parsed.data.name}".` }
}

export async function updateBusinessAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = updateBusinessSchema.safeParse({
    id: formData.get("id"),
    code: formData.get("code"),
    name: formData.get("name"),
    category: formData.get("category"),
    roomId: formData.get("roomId"),
    openDate: formData.get("openDate"),
    status: formData.get("status") || "active",
    taxRatePercent: formData.get("taxRatePercent") ?? 20,
    managerName: formData.get("managerName"),
    description: formData.get("description") || "",
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid business input.",
    }
  }

  const result = await updateBusiness(parsed.data.id, {
    code: parsed.data.code.toUpperCase(),
    name: parsed.data.name,
    category: parsed.data.category,
    roomId: parsed.data.roomId,
    openDate: parsed.data.openDate,
    status: parsed.data.status,
    taxRateBps: Math.round(parsed.data.taxRatePercent * 100),
    managerName: parsed.data.managerName,
    description: parsed.data.description,
  })

  if (result.error) {
    return { ok: false, message: result.error }
  }

  revalidatePath("/", "layout")
  return { ok: true, message: `Updated "${parsed.data.name}".` }
}

export async function deleteBusinessAction(
  id: string,
  mode: "archive" | "permanent"
) {
  const result = await deleteBusiness(id, mode)
  if (!result.ok) {
    return { ok: false, message: result.error }
  }
  revalidatePath("/", "layout")
  return {
    ok: true,
    message:
      mode === "archive"
        ? "Business paused and preserved for historical reports."
        : "Business and linked records permanently removed from memory.",
  }
}
