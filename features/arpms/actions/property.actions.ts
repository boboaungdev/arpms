"use server"

import { revalidatePath } from "next/cache"

import {
  createPropertySchema,
  createUnitSchema,
} from "@/features/arpms/schemas"
import {
  createPropertyService,
  createUnitService,
} from "@/features/arpms/services"
import type { ActionResult } from "@/features/arpms/types"
import { requireActionSession } from "@/features/auth/services"

function cleanStr(val: FormDataEntryValue | null): string {
  return typeof val === "string" ? val.trim() : ""
}

export async function createPropertyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = createPropertySchema.safeParse({
    name: cleanStr(formData.get("name")),
    street: cleanStr(formData.get("street")),
    city: cleanStr(formData.get("city")),
    postcode: cleanStr(formData.get("postcode")),
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid property fields.",
    }
  }

  const res = await createPropertyService(parsed.data)
  if (res.ok) revalidatePath("/", "layout")
  return res
}

export async function createUnitAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = createUnitSchema.safeParse({
    propertyId: cleanStr(formData.get("propertyId")),
    unitLabel: cleanStr(formData.get("unitLabel")),
    unitType: cleanStr(formData.get("unitType")) || "flat",
    floor: cleanStr(formData.get("floor")) || "Ground",
    weeklyRentMajor: formData.get("weeklyRentMajor"),
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid unit details.",
    }
  }

  const res = await createUnitService(parsed.data)
  if (res.ok) revalidatePath("/", "layout")
  return res
}
