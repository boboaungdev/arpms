import { eq } from "drizzle-orm"

import { getDb, isDatabaseConfigured } from "@/lib/db"
import { automationRules, fxRates } from "@/lib/db/schemas"
import { seedPostgresDatabase } from "@/lib/db/seed"
import { getMockDb, mutateMockDb, resetMockDb } from "@/lib/mock-db/store"
import type { AutomationRule, FxRates } from "@/features/arpms/types"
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

export async function getAutomationRule(): Promise<AutomationRule> {
  const db = getDb()
  if (!db) return { ...getMockDb().automationRule }
  const [row] = await db.select().from(automationRules)
  if (!row) return { ...getMockDb().automationRule }
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    enabled: row.enabled,
    scheduleDay: "Thursday",
    arrearsAlertThresholdWeeks: row.arrearsAlertThresholdWeeks,
    autoSeparateVoidLoss: row.autoSeparateVoidLoss,
    lastRunAt: row.lastRunAt ?? undefined,
  }
}

export async function updateAutomationLastRun(iso: string): Promise<void> {
  const db = getDb()
  if (!db) {
    mutateMockDb((mock) => {
      mock.automationRule.lastRunAt = iso
    })
    return
  }
  await db
    .update(automationRules)
    .set({ lastRunAt: iso })
    .where(eq(automationRules.id, "auto-weekly-rent"))
}

export async function getPortfolioFxRates(): Promise<FxRates> {
  const db = getDb()
  if (!db) return { ...getMockDb().fxRates }
  const rows = await db.select().from(fxRates)
  const rates: FxRates = { ...getMockDb().fxRates }
  for (const r of rows) {
    if (r.code === "GBP" || r.code === "USD" || r.code === "THB" || r.code === "EUR") {
      rates[r.code] = r.ratePerGbp
    }
  }
  return rates
}

export async function getPortfolioDataset(taxYearId?: string) {
  const taxYears = await findAllTaxYears()
  const activeTaxYear =
    (taxYearId ? taxYears.find((y) => y.id === taxYearId) : undefined) ??
    taxYears[0]

  const [
    properties,
    units,
    tenancies,
    weeklyCharges,
    rentPayments,
    complianceRecords,
    operationalEntries,
    automationRule,
    fxRatesMap,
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
    getPortfolioFxRates(),
  ])

  return {
    storageMode: isDatabaseConfigured()
      ? ("supabase_postgres" as const)
      : ("in_memory_fallback" as const),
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
    fxRates: fxRatesMap,
  }
}

export async function resetPortfolioDatabase(): Promise<void> {
  const db = getDb()
  if (!db) {
    resetMockDb()
    return
  }
  await seedPostgresDatabase(db)
}
