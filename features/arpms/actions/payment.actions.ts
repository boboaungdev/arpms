"use server"

import { invalidateArpmsCaches } from "@/features/arpms/services/cache.service"
import { normalizeDateInputToIso } from "@/lib/format/date"

import {
  deleteRentPaymentSchema,
  recordRentPaymentSchema,
  updateRentPaymentSchema,
} from "@/features/arpms/schemas/payment.schema"
import {
  deleteRentPaymentService,
  recordRentPaymentService,
  updateRentPaymentService,
} from "@/features/arpms/services/mutations.service"
import type { ActionResult } from "@/features/arpms/types/actions"
import { requireAdminActionSession } from "@/features/auth/services/session.service"

function cleanStr(val: FormDataEntryValue | null): string {
  return typeof val === "string" ? val.trim() : ""
}

export async function recordRentPaymentAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = recordRentPaymentSchema.safeParse({
    taxYearId: cleanStr(formData.get("taxYearId")) || undefined,
    unitId: cleanStr(formData.get("unitId")),
    paymentDate: normalizeDateInputToIso(cleanStr(formData.get("paymentDate"))),
    weekCommencing: cleanStr(formData.get("weekCommencing")) || undefined,
    amountMajor: formData.get("amountMajor"),
    commissionMajor:
      formData.get("commissionMajor") !== null &&
      String(formData.get("commissionMajor")).trim() !== ""
        ? formData.get("commissionMajor")
        : undefined,
    netMajor:
      formData.get("netMajor") !== null &&
      String(formData.get("netMajor")).trim() !== ""
        ? formData.get("netMajor")
        : undefined,
    paymentMethod: cleanStr(formData.get("paymentMethod")) || "bank_transfer",
    payerType: cleanStr(formData.get("payerType")) || "tenant",
    referenceNo: cleanStr(formData.get("referenceNo")) || undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid payment details.",
    }
  }

  const res = await recordRentPaymentService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function updateRentPaymentAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = updateRentPaymentSchema.safeParse({
    paymentId: cleanStr(formData.get("paymentId")),
    unitId: cleanStr(formData.get("unitId")),
    paymentDate: normalizeDateInputToIso(cleanStr(formData.get("paymentDate"))),
    weekCommencing: cleanStr(formData.get("weekCommencing")) || undefined,
    amountMajor: formData.get("amountMajor"),
    commissionMajor:
      formData.get("commissionMajor") !== null &&
      String(formData.get("commissionMajor")).trim() !== ""
        ? formData.get("commissionMajor")
        : undefined,
    netMajor:
      formData.get("netMajor") !== null &&
      String(formData.get("netMajor")).trim() !== ""
        ? formData.get("netMajor")
        : undefined,
    paymentMethod: cleanStr(formData.get("paymentMethod")) || "bank_transfer",
    payerType: cleanStr(formData.get("payerType")) || "tenant",
    referenceNo: cleanStr(formData.get("referenceNo")) || undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid payment update.",
    }
  }

  const res = await updateRentPaymentService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function deleteRentPaymentAction(
  paymentId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = deleteRentPaymentSchema.safeParse({ paymentId })
  if (!parsed.success) {
    return { ok: false, message: "Invalid payment ID." }
  }

  const res = await deleteRentPaymentService(parsed.data.paymentId, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}
