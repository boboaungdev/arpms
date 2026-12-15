"use server"

import { invalidateArpmsCaches } from "@/features/arpms/services/cache.service"

import {
  deleteTenancySchema,
  moveInTenancySchema,
  updateTenancySchema,
  vacateUnitSchema,
} from "@/features/arpms/schemas/tenancy.schema"
import {
  deleteTenancyService,
  moveInTenancyService,
  updateTenancyService,
  vacateUnitService,
} from "@/features/arpms/services/mutations.service"
import type { ActionResult } from "@/features/arpms/types/actions"
import type { BillingCadence } from "@/features/arpms/types/domain"
import { requireAdminActionSession } from "@/features/auth/services/session.service"

function cleanStr(val: FormDataEntryValue | null): string {
  return typeof val === "string" ? val.trim() : ""
}

export async function moveInTenancyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const monthlyVal = formData.get("monthlyRentMajor")
  const weeklyVal = formData.get("weeklyRentMajor")
  const parsed = moveInTenancySchema.safeParse({
    unitId: cleanStr(formData.get("unitId")),
    tenantNamesRaw: cleanStr(formData.get("tenantNamesRaw")),
    startDate: cleanStr(formData.get("startDate")),
    monthlyRentMajor:
      monthlyVal !== null && String(monthlyVal).trim() !== ""
        ? monthlyVal
        : undefined,
    weeklyRentMajor:
      weeklyVal !== null && String(weeklyVal).trim() !== ""
        ? weeklyVal
        : undefined,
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

  const res = await moveInTenancyService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function updateTenancyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const monthlyRentVal = formData.get("monthlyRentMajor")
  const weeklyRentVal = formData.get("weeklyRentMajor")
  const depositVal = formData.get("depositMajor")
  const rawCadence = cleanStr(formData.get("billingCadence"))
  const rawSource = cleanStr(formData.get("paymentSource"))

  const parsed = updateTenancySchema.safeParse({
    tenancyId: cleanStr(formData.get("tenancyId")),
    tenantNamesRaw: cleanStr(formData.get("tenantNamesRaw")),
    status: cleanStr(formData.get("status")) || "active",
    startDate: cleanStr(formData.get("startDate")) || undefined,
    noticeLeaveDate: cleanStr(formData.get("noticeLeaveDate")) || undefined,
    endDate: cleanStr(formData.get("endDate")) || undefined,
    monthlyRentMajor:
      monthlyRentVal !== null && String(monthlyRentVal).trim() !== ""
        ? monthlyRentVal
        : undefined,
    weeklyRentMajor:
      weeklyRentVal !== null && String(weeklyRentVal).trim() !== ""
        ? weeklyRentVal
        : undefined,
    billingCadence: (rawCadence || undefined) as BillingCadence | undefined,
    paymentSource: (rawSource || undefined) as
      | "tenant"
      | "housing_benefit"
      | "mixed"
      | undefined,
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

  const res = await updateTenancyService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function vacateUnitAction(
  tenancyId: string,
  leaveDateIso: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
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
    parsed.data.leaveDateIso,
    auth.user
  )
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function deleteTenancyAction(
  tenancyId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = deleteTenancySchema.safeParse({ tenancyId })
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid tenancy ID.",
    }
  }

  const res = await deleteTenancyService(parsed.data.tenancyId, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}
