"use server"

import { revalidatePath } from "next/cache"

import {
  createComplianceRecordSchema,
  createOperationalEntrySchema,
  markComplianceRenewedSchema,
} from "@/features/arpms/schemas"
import {
  createComplianceRecordService,
  createOperationalEntryService,
  deleteComplianceRecordService,
  deleteOperationalEntryService,
  markComplianceRenewedService,
} from "@/features/arpms/services"
import type { ActionResult } from "@/features/arpms/types"
import { requireAdminActionSession } from "@/features/auth/services"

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
  if (res.ok) revalidatePath("/", "layout")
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
  if (res.ok) revalidatePath("/", "layout")
  return res
}

export async function deleteComplianceRecordAction(
  recordId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const res = await deleteComplianceRecordService(recordId, auth.user)
  if (res.ok) revalidatePath("/", "layout")
  return res
}

export async function createOperationalEntryAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = createOperationalEntrySchema.safeParse({
    propertyId: cleanStr(formData.get("propertyId")),
    unitId: cleanStr(formData.get("unitId")) || undefined,
    entryDate: cleanStr(formData.get("entryDate")),
    kind: cleanStr(formData.get("kind")) || "note",
    category: cleanStr(formData.get("category")) || "general",
    title: cleanStr(formData.get("title")),
    amountMajor: formData.get("amountMajor") || 0,
    referenceNo: cleanStr(formData.get("referenceNo")) || undefined,
    holderOrVendor: cleanStr(formData.get("holderOrVendor")) || undefined,
    notes: cleanStr(formData.get("notes")) || undefined,
  })

  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Invalid operational entry.",
    }
  }

  const res = await createOperationalEntryService(parsed.data, auth.user)
  if (res.ok) revalidatePath("/", "layout")
  return res
}

export async function deleteOperationalEntryAction(
  entryId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const res = await deleteOperationalEntryService(entryId, auth.user)
  if (res.ok) revalidatePath("/", "layout")
  return res
}
