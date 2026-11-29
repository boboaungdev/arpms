"use server"

import { revalidatePath } from "next/cache"

import { convertMinorToGbp, parseMajorToMinor } from "@/lib/format/money"
import { getMockDb } from "@/lib/mock-db/store"
import { getCurrencyContext } from "@/features/currency/repository"
import {
  createInsurancePolicy,
  createStaffMember,
  deleteInsurancePolicy,
  deleteStaffMember,
  toggleStaffActive,
} from "./repository"
import { createPolicySchema, createStaffSchema } from "./validation"

export async function createInsurancePolicyAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = createPolicySchema.safeParse({
    businessId: formData.get("businessId"),
    policyType: formData.get("policyType") || "fire_insurance",
    title: formData.get("title"),
    providerName: formData.get("providerName"),
    policyNumber: formData.get("policyNumber"),
    startDate: formData.get("startDate"),
    expiryDate: formData.get("expiryDate"),
    premiumMajor: formData.get("premiumMajor") || 0,
    coverageMajor: formData.get("coverageMajor") || 0,
    notes: formData.get("notes") || "",
  })

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message }
  }

  const biz = getMockDb().businesses.find(
    (b) => b.id === parsed.data.businessId
  )
  if (!biz) return { ok: false, message: "Business not found." }

  const { activeCurrency, fxRates } = await getCurrencyContext()
  const premiumMinorGbp = convertMinorToGbp(
    parseMajorToMinor(parsed.data.premiumMajor),
    activeCurrency,
    fxRates
  )
  const coverageMinorGbp = convertMinorToGbp(
    parseMajorToMinor(parsed.data.coverageMajor),
    activeCurrency,
    fxRates
  )

  await createInsurancePolicy({
    businessId: biz.id,
    roomId: biz.roomId,
    policyType: parsed.data.policyType,
    title: parsed.data.title,
    providerName: parsed.data.providerName,
    policyNumber: parsed.data.policyNumber,
    startDate: parsed.data.startDate,
    expiryDate: parsed.data.expiryDate,
    premiumMinorGbp,
    coverageMinorGbp,
    notes: parsed.data.notes,
  })

  revalidatePath("/", "layout")
  return { ok: true, message: `Added policy "${parsed.data.policyNumber}".` }
}

export async function deleteInsurancePolicyAction(id: string) {
  await deleteInsurancePolicy(id)
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function createStaffMemberAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = createStaffSchema.safeParse({
    businessId: formData.get("businessId"),
    fullName: formData.get("fullName"),
    role: formData.get("role"),
    monthlyBaseMajor: formData.get("monthlyBaseMajor") || 0,
    startDate: formData.get("startDate"),
  })

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message }
  }

  const { activeCurrency, fxRates } = await getCurrencyContext()
  const monthlyBaseMinorGbp = convertMinorToGbp(
    parseMajorToMinor(parsed.data.monthlyBaseMajor),
    activeCurrency,
    fxRates
  )

  await createStaffMember({
    businessId: parsed.data.businessId,
    fullName: parsed.data.fullName,
    role: parsed.data.role,
    monthlyBaseMinorGbp,
    startDate: parsed.data.startDate,
    active: true,
  })

  revalidatePath("/", "layout")
  return { ok: true, message: `Added staff "${parsed.data.fullName}".` }
}

export async function toggleStaffActiveAction(id: string) {
  await toggleStaffActive(id)
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function deleteStaffMemberAction(id: string) {
  await deleteStaffMember(id)
  revalidatePath("/", "layout")
  return { ok: true }
}
