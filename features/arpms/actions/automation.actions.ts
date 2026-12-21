"use server"

import { invalidateArpmsCaches } from "@/features/arpms/services/cache.service"

import {
  importCsvDirectorySchema,
  rolloverNewTaxYearSchema,
  updateBusinessTaxSettingsSchema,
  updateCompanyProfileSchema,
  updateDefaultCommissionSchema,
} from "@/features/arpms/schemas/automation.schema"
import {
  catchUpTaxYearWeeks,
  createAndRolloverTaxYear,
  generateNextWeekCycle,
} from "@/features/arpms/services/automation.service"
import { importParsedDirectoryRows } from "@/features/arpms/services/csv-import.service"
import { parseLegacyDirectoryCsv } from "@/features/arpms/services/csv-parser.service"
import {
  updateBusinessTaxSettingsService,
  updateCompanyProfileService,
  updateDefaultCommissionService,
} from "@/features/arpms/services/mutations.service"
import type { ActionResult } from "@/features/arpms/types/actions"
import {
  requireAdminActionSession,
  requireOwnerActionSession,
} from "@/features/auth/services/session.service"

export async function runNextWeekAutomationAction(
  taxYearId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const res = await generateNextWeekCycle(taxYearId, auth.user)
  invalidateArpmsCaches({ portfolio: true, audit: true })
  return {
    ok: true,
    message:
      res.addedCount > 0
        ? `Generated ${res.addedCount} weekly rent charges through Week ${res.weekNumber} (${res.weekCommencing}).`
        : `All units are already up to date through Week ${res.weekNumber}.`,
  }
}

export async function catchUpWeek52AutomationAction(
  taxYearId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const res = await catchUpTaxYearWeeks(taxYearId, 52, auth.user)
  invalidateArpmsCaches({ portfolio: true, audit: true })
  return {
    ok: true,
    message:
      res.addedCount > 0
        ? `Generated ${res.addedCount} rent schedule rows across all units for the full financial year.`
        : "All units already have full financial year rent schedules generated.",
  }
}

export async function rolloverNewTaxYearAction(
  startYear: number,
  initialWeeks = 4
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsed = rolloverNewTaxYearSchema.safeParse({ startYear, initialWeeks })
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Invalid tax year parameters.",
    }
  }

  const res = await createAndRolloverTaxYear(
    parsed.data.startYear,
    parsed.data.initialWeeks,
    auth.user
  )
  invalidateArpmsCaches({ portfolio: true, audit: true })
  return {
    ok: true,
    message: `Created/updated ${res.label} with ${res.generatedCharges} automated weekly charges and carried forward closing tenancy balances.`,
    extraId: res.taxYearId,
  }
}

export async function importCsvDirectoryAction(
  csvText: string,
  taxYearId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const parsedInput = importCsvDirectorySchema.safeParse({ csvText, taxYearId })
  if (!parsedInput.success) {
    return {
      ok: false,
      message: parsedInput.error.issues[0]?.message ?? "Invalid CSV payload.",
    }
  }

  const parsedCsv = parseLegacyDirectoryCsv(parsedInput.data.csvText)
  if (parsedCsv.rows.length === 0) {
    return {
      ok: false,
      message: parsedCsv.warnings[0] ?? "No valid rows found in CSV.",
    }
  }

  const res = await importParsedDirectoryRows(
    parsedCsv.rows,
    parsedInput.data.taxYearId,
    auth.user
  )
  invalidateArpmsCaches({ portfolio: true, audit: true })
  return {
    ok: true,
    message: `Imported ${parsedCsv.rows.length} rows (${res.createdProperties} new properties, ${res.createdUnits} new units, ${res.updatedUnits} updated).`,
  }
}

export async function updateBusinessTaxSettingsAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const parsed = updateBusinessTaxSettingsSchema.safeParse({
    taxRatePct: formData.get("taxRatePct") ?? 0,
    arrearsAlertThresholdWeeks: formData.get("arrearsAlertThresholdWeeks") ?? 2,
  })
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid tax settings.",
    }
  }

  const res = await updateBusinessTaxSettingsService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function updateCompanyProfileAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const parsed = updateCompanyProfileSchema.safeParse({
    companyName: String(formData.get("companyName") ?? ""),
    shortCode: String(formData.get("shortCode") ?? ""),
    tagline: String(formData.get("tagline") ?? ""),
    registrationNumber: String(formData.get("registrationNumber") ?? ""),
    addressLine: String(formData.get("addressLine") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    defaultApprovedBy: String(formData.get("defaultApprovedBy") ?? ""),
  })
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Invalid company profile fields.",
    }
  }

  const res = await updateCompanyProfileService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}

export async function updateDefaultCommissionAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireOwnerActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const rawPct = formData.get("commissionPct")
  if (rawPct === null || String(rawPct).trim() === "") {
    return { ok: false, message: "Enter a commission percentage (0–100)." }
  }

  const parsed = updateDefaultCommissionSchema.safeParse({
    commissionPct: rawPct,
  })
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Invalid commission percentage.",
    }
  }

  const res = await updateDefaultCommissionService(parsed.data, auth.user)
  if (res.ok) invalidateArpmsCaches({ portfolio: true, audit: true })
  return res
}
