"use server"

import { revalidatePath } from "next/cache"

import {
  importCsvDirectorySchema,
  rolloverNewTaxYearSchema,
  updateBusinessTaxSettingsSchema,
} from "@/features/arpms/schemas/automation.schema"
import {
  catchUpTaxYearWeeks,
  createAndRolloverTaxYear,
  generateNextWeekCycle,
} from "@/features/arpms/services/automation.service"
import { importParsedDirectoryRows } from "@/features/arpms/services/csv-import.service"
import { parseLegacyDirectoryCsv } from "@/features/arpms/services/csv-parser.service"
import { updateBusinessTaxSettingsService } from "@/features/arpms/services/mutations.service"
import type { ActionResult } from "@/features/arpms/types/actions"
import { requireAdminActionSession } from "@/features/auth/services/session.service"

export async function runNextWeekAutomationAction(
  taxYearId: string
): Promise<ActionResult> {
  const auth = await requireAdminActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }
  const res = await generateNextWeekCycle(taxYearId, auth.user)
  revalidatePath("/", "layout")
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
  revalidatePath("/", "layout")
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
  revalidatePath("/", "layout")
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
  revalidatePath("/", "layout")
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
  if (res.ok) revalidatePath("/", "layout")
  return res
}
