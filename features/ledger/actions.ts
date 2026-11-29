"use server"

import { revalidatePath } from "next/cache"

import { convertMinorToGbp, parseMajorToMinor } from "@/lib/format/money"
import { getCurrencyContext } from "@/features/currency/repository"
import {
  createLedgerEntry,
  deleteLedgerEntry,
  updateLedgerEntry,
} from "./repository"
import type { LedgerEntryMetadata } from "./types"
import {
  ledgerEntryInputSchema,
  updateLedgerEntrySchema,
} from "./validation"

function extractFormPayload(formData: FormData) {
  const cleanOpt = (key: string) => {
    const val = formData.get(key)
    return typeof val === "string" && val.trim() ? val.trim() : undefined
  }

  return {
    businessId: formData.get("businessId"),
    entryDate: formData.get("entryDate"),
    entryKind: formData.get("entryKind"),
    categoryId: formData.get("categoryId"),
    title: formData.get("title"),
    amountMajor: formData.get("amountMajor") || 0,
    noteText: formData.get("noteText") || "",
    staffName: cleanOpt("staffName"),
    staffRole: cleanOpt("staffRole"),
    periodStart: cleanOpt("periodStart"),
    periodEnd: cleanOpt("periodEnd"),
    paymentMethod: cleanOpt("paymentMethod"),
    referenceNo: cleanOpt("referenceNo"),
    vendorOrSource: cleanOpt("vendorOrSource"),
    policyNumber: cleanOpt("policyNumber"),
    providerName: cleanOpt("providerName"),
    expiryDate: cleanOpt("expiryDate"),
    noteTag: cleanOpt("noteTag"),
  }
}

export async function createLedgerEntryAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const raw = extractFormPayload(formData)
  const parsed = ledgerEntryInputSchema.safeParse(raw)

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid entry fields.",
    }
  }

  const { activeCurrency, fxRates } = await getCurrencyContext()
  const minorInSelected =
    parsed.data.entryKind === "note"
      ? 0
      : parseMajorToMinor(parsed.data.amountMajor)
  const amountMinorGbp = convertMinorToGbp(
    minorInSelected,
    activeCurrency,
    fxRates
  )

  const metadata: LedgerEntryMetadata = {
    staffName: parsed.data.staffName,
    staffRole: parsed.data.staffRole,
    periodStart: parsed.data.periodStart,
    periodEnd: parsed.data.periodEnd,
    paymentMethod: parsed.data.paymentMethod,
    referenceNo: parsed.data.referenceNo,
    vendorOrSource: parsed.data.vendorOrSource,
    policyNumber: parsed.data.policyNumber,
    providerName: parsed.data.providerName,
    expiryDate: parsed.data.expiryDate,
    noteTag: parsed.data.noteTag,
  }

  await createLedgerEntry({
    businessId: parsed.data.businessId,
    entryDate: parsed.data.entryDate,
    entryKind: parsed.data.entryKind,
    categoryId: parsed.data.categoryId,
    title: parsed.data.title,
    amountMinorGbp,
    noteText: parsed.data.noteText,
    metadata,
  })

  revalidatePath("/", "layout")
  return { ok: true, message: `Saved entry "${parsed.data.title}".` }
}

export async function updateLedgerEntryAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const raw = {
    ...extractFormPayload(formData),
    id: formData.get("id"),
  }
  const parsed = updateLedgerEntrySchema.safeParse(raw)

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid entry update.",
    }
  }

  const { activeCurrency, fxRates } = await getCurrencyContext()
  const minorInSelected =
    parsed.data.entryKind === "note"
      ? 0
      : parseMajorToMinor(parsed.data.amountMajor)
  const amountMinorGbp = convertMinorToGbp(
    minorInSelected,
    activeCurrency,
    fxRates
  )

  await updateLedgerEntry(parsed.data.id, {
    businessId: parsed.data.businessId,
    entryDate: parsed.data.entryDate,
    entryKind: parsed.data.entryKind,
    categoryId: parsed.data.categoryId,
    title: parsed.data.title,
    amountMinorGbp,
    noteText: parsed.data.noteText,
    metadata: {
      staffName: parsed.data.staffName,
      staffRole: parsed.data.staffRole,
      periodStart: parsed.data.periodStart,
      periodEnd: parsed.data.periodEnd,
      paymentMethod: parsed.data.paymentMethod,
      referenceNo: parsed.data.referenceNo,
      vendorOrSource: parsed.data.vendorOrSource,
      policyNumber: parsed.data.policyNumber,
      providerName: parsed.data.providerName,
      expiryDate: parsed.data.expiryDate,
      noteTag: parsed.data.noteTag,
    },
  })

  revalidatePath("/", "layout")
  return { ok: true, message: `Updated "${parsed.data.title}".` }
}

export async function deleteLedgerEntryAction(id: string) {
  const ok = await deleteLedgerEntry(id)
  if (!ok) return { ok: false, message: "Entry not found." }
  revalidatePath("/", "layout")
  return { ok: true }
}
