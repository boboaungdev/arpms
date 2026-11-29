"use server"

import { revalidatePath } from "next/cache"

import {
  moveInTenancySchema,
  updateTenancySchema,
  vacateUnitSchema,
} from "@/features/arpms/schemas"
import {
  moveInTenancyService,
  updateTenancyService,
  vacateUnitService,
} from "@/features/arpms/services"
import type { ActionResult } from "@/features/arpms/types"
import { requireActionSession } from "@/features/auth/services"

function cleanStr(val: FormDataEntryValue | null): string {
  return typeof val === "string" ? val.trim() : ""
}

export async function moveInTenancyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = moveInTenancySchema.safeParse({
    unitId: cleanStr(formData.get("unitId")),
    tenantNamesRaw: cleanStr(formData.get("tenantNamesRaw")),
    startDate: cleanStr(formData.get("startDate")),
    weeklyRentMajor: formData.get("weeklyRentMajor"),
    billingCadence: cleanStr(formData.get("billingCadence")) || "pcm",
    openingBalanceMajor: formData.get("openingBalanceMajor") || 0,
    depositMajor: formData.get("depositMajor") || 0,
    depositHolder: cleanStr(formData.get("depositHolder")) || "Landlord Deposit",
    paymentSource: cleanStr(formData.get("paymentSource")) || "tenant",
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid tenancy details.",
    }
  }

  const res = await moveInTenancyService(parsed.data)
  if (res.ok) revalidatePath("/", "layout")
  return res
}

export async function updateTenancyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const weeklyRentVal = formData.get("weeklyRentMajor")
  const depositVal = formData.get("depositMajor")

  const parsed = updateTenancySchema.safeParse({
    tenancyId: cleanStr(formData.get("tenancyId")),
    tenantNamesRaw: cleanStr(formData.get("tenantNamesRaw")),
    status: cleanStr(formData.get("status")) || "active",
    noticeLeaveDate: cleanStr(formData.get("noticeLeaveDate")) || undefined,
    endDate: cleanStr(formData.get("endDate")) || undefined,
    weeklyRentMajor:
      weeklyRentVal !== null && String(weeklyRentVal).trim() !== ""
        ? weeklyRentVal
        : undefined,
    depositMajor:
      depositVal !== null && String(depositVal).trim() !== ""
        ? depositVal
        : undefined,
    depositHolder: cleanStr(formData.get("depositHolder")) || undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid tenancy update.",
    }
  }

  const res = await updateTenancyService(parsed.data)
  if (res.ok) revalidatePath("/", "layout")
  return res
}

export async function vacateUnitAction(
  tenancyId: string,
  leaveDateIso: string
): Promise<ActionResult> {
  const auth = await requireActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = vacateUnitSchema.safeParse({ tenancyId, leaveDateIso })
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid checkout date.",
    }
  }

  const res = await vacateUnitService(
    parsed.data.tenancyId,
    parsed.data.leaveDateIso
  )
  if (res.ok) revalidatePath("/", "layout")
  return res
}
