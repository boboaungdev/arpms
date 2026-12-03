import { cache } from "react"
import { eq } from "drizzle-orm"

import type { AutomationRule } from "@/features/arpms/types/domain"
import { getDb } from "@/lib/db/client"
import { automationRules } from "@/lib/db/schemas/settings"
import { pickActiveTaxYear } from "@/lib/format/date"
import {
  findAllComplianceRecords,
  findAllOperationalEntries,
} from "./compliance.repository"
import { findAllProperties, findAllUnits } from "./properties.repository"
import {
  findAllRentPayments,
  findAllTaxYears,
  findWeeklyChargesByTaxYear,
} from "./rent-ledger.repository"
import { findAllTenancies } from "./tenancies.repository"

const DEFAULT_AUTOMATION_RULE: AutomationRule = {
  id: "auto-weekly-rent",
  name: "Monthly Rent & Financial Year (FY) Billing Engine",
  description:
    "Tracks Monthly Rent (PCM) expectations across active tenancies while isolating Vacant Units (Void) so empty periods never inflate Overdue Rent (Arrears).",
  enabled: true,
  scheduleDay: "Thursday",
  arrearsAlertThresholdWeeks: 2,
  autoSeparateVoidLoss: true,
  taxRateBps: 0,
}

export async function getAutomationRule(): Promise<AutomationRule> {
  const db = getDb()
  const [existing] = await db.select().from(automationRules)
  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      description: existing.description,
      enabled: existing.enabled,
      scheduleDay: "Thursday",
      arrearsAlertThresholdWeeks: existing.arrearsAlertThresholdWeeks,
      autoSeparateVoidLoss: existing.autoSeparateVoidLoss,
      taxRateBps: existing.taxRateBps ?? 0,
      lastRunAt: existing.lastRunAt ?? undefined,
    }
  }

  await db
    .insert(automationRules)
    .values({
      ...DEFAULT_AUTOMATION_RULE,
      lastRunAt: null,
    })
    .onConflictDoNothing({ target: automationRules.id })

  const [created] = await db.select().from(automationRules)
  if (!created) return DEFAULT_AUTOMATION_RULE

  return {
    id: created.id,
    name: created.name,
    description: created.description,
    enabled: created.enabled,
    scheduleDay: "Thursday",
    arrearsAlertThresholdWeeks: created.arrearsAlertThresholdWeeks,
    autoSeparateVoidLoss: created.autoSeparateVoidLoss,
    taxRateBps: created.taxRateBps ?? 0,
    lastRunAt: created.lastRunAt ?? undefined,
  }
}

export async function updateBusinessSettingsRule(params: {
  taxRateBps: number
  arrearsAlertThresholdWeeks: number
}): Promise<void> {
  await getAutomationRule()
  const db = getDb()
  await db
    .update(automationRules)
    .set({
      taxRateBps: params.taxRateBps,
      arrearsAlertThresholdWeeks: params.arrearsAlertThresholdWeeks,
    })
    .where(eq(automationRules.id, DEFAULT_AUTOMATION_RULE.id))
}

export async function updateAutomationLastRun(iso: string): Promise<void> {
  const db = getDb()
  await db
    .update(automationRules)
    .set({ lastRunAt: iso })
    .where(eq(automationRules.id, DEFAULT_AUTOMATION_RULE.id))
}

const getCachedTaxYears = cache(findAllTaxYears)

const loadDatasetForTaxYearId = cache(async (activeTaxYearId: string) => {
  const taxYears = await getCachedTaxYears()
  const activeTaxYear =
    (activeTaxYearId
      ? taxYears.find((y) => y.id === activeTaxYearId)
      : undefined) ?? pickActiveTaxYear(taxYears)

  const [
    properties,
    units,
    tenancies,
    weeklyCharges,
    allRentPayments,
    complianceRecords,
    operationalEntries,
    automationRule,
  ] = await Promise.all([
    findAllProperties(),
    findAllUnits(),
    findAllTenancies(),
    activeTaxYear
      ? findWeeklyChargesByTaxYear(activeTaxYear.id)
      : Promise.resolve([]),
    findAllRentPayments(),
    findAllComplianceRecords(),
    findAllOperationalEntries(),
    getAutomationRule(),
  ])

  const rentPayments = activeTaxYear
    ? allRentPayments.filter((p) => p.taxYearId === activeTaxYear.id)
    : []

  return {
    taxYears,
    activeTaxYear,
    properties,
    units,
    tenancies,
    weeklyCharges,
    rentPayments,
    allRentPayments,
    complianceRecords,
    operationalEntries,
    automationRule,
  }
})

export const getPortfolioDataset = cache(async (taxYearId?: string) => {
  const taxYears = await getCachedTaxYears()
  const activeTaxYear =
    (taxYearId ? taxYears.find((y) => y.id === taxYearId) : undefined) ??
    pickActiveTaxYear(taxYears)
  return loadDatasetForTaxYearId(activeTaxYear?.id ?? "")
})
