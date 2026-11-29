import { cache } from "react"
import { eq } from "drizzle-orm"

import type { AutomationRule } from "@/features/arpms/types"
import { getDb } from "@/lib/db"
import { automationRules } from "@/lib/db/schemas"
import {
  findAllComplianceRecords,
  findAllOperationalEntries,
} from "./compliance.repository"
import { findAllProperties, findAllUnits } from "./properties.repository"
import {
  findAllTaxYears,
  findRentPaymentsByTaxYear,
  findWeeklyChargesByTaxYear,
} from "./rent-ledger.repository"
import { findAllTenancies } from "./tenancies.repository"

const DEFAULT_AUTOMATION_RULE: AutomationRule = {
  id: "auto-weekly-rent",
  name: "Thursday W.COMM Rent Charge Engine",
  description:
    "Automatically accrues weekly rent for active tenancies every Thursday while isolating Vacant (Void) weeks so empty periods never inflate tenant arrears.",
  enabled: true,
  scheduleDay: "Thursday",
  arrearsAlertThresholdWeeks: 2,
  autoSeparateVoidLoss: true,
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
    lastRunAt: created.lastRunAt ?? undefined,
  }
}

export async function updateAutomationLastRun(iso: string): Promise<void> {
  const db = getDb()
  await db
    .update(automationRules)
    .set({ lastRunAt: iso })
    .where(eq(automationRules.id, DEFAULT_AUTOMATION_RULE.id))
}

const loadDatasetForTaxYearId = cache(async (activeTaxYearId: string) => {
  const taxYears = await findAllTaxYears()
  const activeTaxYear =
    (activeTaxYearId
      ? taxYears.find((y) => y.id === activeTaxYearId)
      : undefined) ?? taxYears[0]

  const [
    properties,
    units,
    tenancies,
    weeklyCharges,
    rentPayments,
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
    activeTaxYear
      ? findRentPaymentsByTaxYear(activeTaxYear.id)
      : Promise.resolve([]),
    findAllComplianceRecords(),
    findAllOperationalEntries(),
    getAutomationRule(),
  ])

  return {
    taxYears,
    activeTaxYear,
    properties,
    units,
    tenancies,
    weeklyCharges,
    rentPayments,
    complianceRecords,
    operationalEntries,
    automationRule,
  }
})

export const getPortfolioDataset = cache(async (taxYearId?: string) => {
  const taxYears = await findAllTaxYears()
  const activeTaxYear =
    (taxYearId ? taxYears.find((y) => y.id === taxYearId) : undefined) ??
    taxYears[0]
  return loadDatasetForTaxYearId(activeTaxYear?.id ?? "")
})
