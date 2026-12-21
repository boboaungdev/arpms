"use server"

import { invalidateArpmsCaches } from "@/features/arpms/services/cache.service"

import {
  createPropertySchema,
  createUnitSchema,
  deletePropertySchema,
  deleteUnitSchema,
  reorderPropertiesSchema,
  reorderUnitsSchema,
  updatePropertySchema,
  updateUnitSchema,
} from "@/features/arpms/schemas/property.schema"
import {
  createPropertyService,
  createUnitService,
  deletePropertyService,
  deleteUnitService,
  reorderPropertiesService,
  reorderUnitsService,
  updatePropertyService,
  updateUnitService,
} from "@/features/arpms/services/mutations.service"
import type { ActionResult } from "@/features/arpms/types/actions"
import { requireAdminActionSession } from "@/features/auth/services/session.service"

function cleanStr(val: FormDataEntryValue | null): string {
  return typeof val === "string" ? val.trim() : ""
}

export async function createPropertyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = createPropertySchema.safeParse({
    name: cleanStr(formData.get("name")),
    street: cleanStr(formData.get("street")) || undefined,
    city: cleanStr(formData.get("city")) || undefined,
    postcode: cleanStr(formData.get("postcode")) || undefined,
    mortgageLender: cleanStr(formData.get("mortgageLender")) || undefined,
    mortgageAmountMajor:
      formData.get("mortgageAmountMajor") !== null &&
      String(formData.get("mortgageAmountMajor")).trim() !== ""
        ? formData.get("mortgageAmountMajor")
        : undefined,
    mortgageTerm: cleanStr(formData.get("mortgageTerm")) || undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid property fields.",
    }
  }

  const res = await createPropertyService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function updatePropertyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = updatePropertySchema.safeParse({
    propertyId: cleanStr(formData.get("propertyId")),
    code: cleanStr(formData.get("code")) || undefined,
    name: cleanStr(formData.get("name")),
    street: cleanStr(formData.get("street")) || undefined,
    city: cleanStr(formData.get("city")) || undefined,
    postcode: cleanStr(formData.get("postcode")) || undefined,
    mortgageLender: cleanStr(formData.get("mortgageLender")) || undefined,
    mortgageAmountMajor:
      formData.get("mortgageAmountMajor") !== null &&
      String(formData.get("mortgageAmountMajor")).trim() !== ""
        ? formData.get("mortgageAmountMajor")
        : undefined,
    mortgageTerm: cleanStr(formData.get("mortgageTerm")) || undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid property update.",
    }
  }

  const res = await updatePropertyService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function deletePropertyAction(
  propertyId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = deletePropertySchema.safeParse({ propertyId })
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid property ID.",
    }
  }

  const res = await deletePropertyService(parsed.data.propertyId, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function createUnitAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const monthlyVal = formData.get("monthlyRentMajor")
  const weeklyVal = formData.get("weeklyRentMajor")
  const parsed = createUnitSchema.safeParse({
    propertyId: cleanStr(formData.get("propertyId")),
    unitLabel: cleanStr(formData.get("unitLabel")),
    unitType: cleanStr(formData.get("unitType")) || "flat",
    floor: cleanStr(formData.get("floor")) || "Ground",
    monthlyRentMajor:
      monthlyVal !== null && String(monthlyVal).trim() !== ""
        ? monthlyVal
        : undefined,
    weeklyRentMajor:
      weeklyVal !== null && String(weeklyVal).trim() !== ""
        ? weeklyVal
        : undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid unit details.",
    }
  }

  const res = await createUnitService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function updateUnitAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const monthlyVal = formData.get("monthlyRentMajor")
  const weeklyVal = formData.get("weeklyRentMajor")
  const parsed = updateUnitSchema.safeParse({
    unitId: cleanStr(formData.get("unitId")),
    propertyId: cleanStr(formData.get("propertyId")),
    unitLabel: cleanStr(formData.get("unitLabel")),
    unitType: cleanStr(formData.get("unitType")) || "flat",
    floor: cleanStr(formData.get("floor")) || "Ground",
    monthlyRentMajor:
      monthlyVal !== null && String(monthlyVal).trim() !== ""
        ? monthlyVal
        : undefined,
    weeklyRentMajor:
      weeklyVal !== null && String(weeklyVal).trim() !== ""
        ? weeklyVal
        : undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid unit update.",
    }
  }

  const res = await updateUnitService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function deleteUnitAction(unitId: string): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = deleteUnitSchema.safeParse({ unitId })
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid unit ID.",
    }
  }

  const res = await deleteUnitService(parsed.data.unitId, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function reorderPropertiesAction(
  orderedIds: string[]
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = reorderPropertiesSchema.safeParse({ orderedIds })
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid property order.",
    }
  }

  const res = await reorderPropertiesService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function reorderUnitsAction(
  propertyId: string,
  orderedUnitIds: string[]
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = reorderUnitsSchema.safeParse({ propertyId, orderedUnitIds })
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid flat order.",
    }
  }

  const res = await reorderUnitsService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}
