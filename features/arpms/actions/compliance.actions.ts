"use server"

import { invalidateArpmsCaches } from "@/features/arpms/services/cache.service"
import { normalizeDateInputToIso } from "@/lib/format/date"

import {
  createComplianceRecordSchema,
  createOperationalEntrySchema,
  deleteComplianceRecordSchema,
  deleteOperationalEntrySchema,
  markComplianceRenewedSchema,
  updateComplianceRecordSchema,
  updateOperationalEntrySchema,
} from "@/features/arpms/schemas/compliance.schema"
import {
  createComplianceRecordService,
  createOperationalEntryService,
  deleteComplianceRecordService,
  deleteOperationalEntryService,
  markComplianceRenewedService,
  updateComplianceRecordService,
  updateOperationalEntryService,
} from "@/features/arpms/services/mutations.service"
import type { ActionResult } from "@/features/arpms/types/actions"
import { requireAdminActionSession } from "@/features/auth/services/session.service"

function cleanStr(val: FormDataEntryValue | null): string {
  return typeof val === "string" ? val.trim() : ""
}

export async function createComplianceRecordAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = createComplianceRecordSchema.safeParse({
    propertyId: cleanStr(formData.get("propertyId")),
    unitId: cleanStr(formData.get("unitId")) || undefined,
    certType: cleanStr(formData.get("certType")),
    title: cleanStr(formData.get("title")),
    providerName: cleanStr(formData.get("providerName")),
    referenceNumber: cleanStr(formData.get("referenceNumber")),
    issueDate: cleanStr(formData.get("issueDate")),
    expiryDate: cleanStr(formData.get("expiryDate")),
    costMajor: formData.get("costMajor") || 0,
    actionRequired: formData.get("actionRequired") === "on",
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Invalid compliance certificate.",
    }
  }

  const res = await createComplianceRecordService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function updateComplianceRecordAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = updateComplianceRecordSchema.safeParse({
    recordId: cleanStr(formData.get("recordId")),
    propertyId: cleanStr(formData.get("propertyId")),
    unitId: cleanStr(formData.get("unitId")) || undefined,
    certType: cleanStr(formData.get("certType")),
    title: cleanStr(formData.get("title")),
    providerName: cleanStr(formData.get("providerName")),
    referenceNumber: cleanStr(formData.get("referenceNumber")),
    issueDate: cleanStr(formData.get("issueDate")),
    expiryDate: cleanStr(formData.get("expiryDate")),
    costMajor: formData.get("costMajor") || 0,
    actionRequired: formData.get("actionRequired") === "on",
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid compliance update.",
    }
  }

  const res = await updateComplianceRecordService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function markComplianceRenewedAction(
  recordId: string,
  newExpiryDate: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = markComplianceRenewedSchema.safeParse({
    recordId,
    newExpiryDate,
  })
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Invalid renewal expiry date.",
    }
  }

  const res = await markComplianceRenewedService(
    parsed.data.recordId,
    parsed.data.newExpiryDate,
    auth.user
  )
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function deleteComplianceRecordAction(
  recordId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = deleteComplianceRecordSchema.safeParse({ recordId })
  if (!parsed.success) {
    return { ok: false, message: "Invalid certificate ID." }
  }
  const res = await deleteComplianceRecordService(
    parsed.data.recordId,
    auth.user
  )
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function createOperationalEntryAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = createOperationalEntrySchema.safeParse({
    propertyId: cleanStr(formData.get("propertyId")) || undefined,
    unitId: cleanStr(formData.get("unitId")) || undefined,
    entryDate: normalizeDateInputToIso(cleanStr(formData.get("entryDate"))),
    kind: cleanStr(formData.get("kind")) || "expense",
    category: cleanStr(formData.get("category")) || "general",
    title: cleanStr(formData.get("title")),
    amountMajor: formData.get("amountMajor") || 0,
    paymentMethod: cleanStr(formData.get("paymentMethod")) || "bank_transfer",
    referenceNo: cleanStr(formData.get("referenceNo")) || undefined,
    holderOrVendor: cleanStr(formData.get("holderOrVendor")) || undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid financial entry.",
    }
  }

  const res = await createOperationalEntryService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function updateOperationalEntryAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = updateOperationalEntrySchema.safeParse({
    entryId: cleanStr(formData.get("entryId")),
    propertyId: cleanStr(formData.get("propertyId")) || undefined,
    unitId: cleanStr(formData.get("unitId")) || undefined,
    entryDate: normalizeDateInputToIso(cleanStr(formData.get("entryDate"))),
    kind: cleanStr(formData.get("kind")) || "expense",
    category: cleanStr(formData.get("category")) || "general",
    title: cleanStr(formData.get("title")),
    amountMajor: formData.get("amountMajor") || 0,
    paymentMethod: cleanStr(formData.get("paymentMethod")) || "bank_transfer",
    referenceNo: cleanStr(formData.get("referenceNo")) || undefined,
    holderOrVendor: cleanStr(formData.get("holderOrVendor")) || undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid entry update.",
    }
  }

  const res = await updateOperationalEntryService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function deleteOperationalEntryAction(
  entryId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = deleteOperationalEntrySchema.safeParse({ entryId })
  if (!parsed.success) {
    return { ok: false, message: "Invalid entry ID." }
  }
  const res = await deleteOperationalEntryService(
    parsed.data.entryId,
    auth.user
  )
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}
