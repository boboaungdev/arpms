import { cache } from "react"
import { unstable_cache } from "next/cache"
import { eq } from "drizzle-orm"

import { APP_CONSTANTS } from "@/constants/app"
import { ARPMS_CACHE_TAGS } from "@/features/arpms/services/cache.service"

import type {
  AutomationRule,
  CompanyProfile,
} from "@/features/arpms/types/domain"
import { getDb } from "@/lib/db/client"
import { automationRules, companyProfiles } from "@/lib/db/schemas/settings"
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

const DEFAULT_COMMISSION_BPS = APP_CONSTANTS.DEFAULT_COMMISSION_PCT * 100

const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  id: "default",
  companyName: APP_CONSTANTS.DEFAULT_COMPANY_NAME,
  shortCode: "21C",
  tagline: "Property Management & Accounts",
  registrationNumber: "",
  addressLine: "",
  phone: "",
  email: APP_CONSTANTS.DEFAULT_COMPANY_EMAIL,
  defaultApprovedBy: "Director",
  defaultCommissionBps: DEFAULT_COMMISSION_BPS,
}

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

function mapCompanyProfileRow(
  row: typeof companyProfiles.$inferSelect
): CompanyProfile {
  return {
    id: row.id,
    companyName: row.companyName,
    shortCode: row.shortCode,
    tagline: row.tagline,
    registrationNumber: row.registrationNumber,
    addressLine: row.addressLine,
    phone: row.phone,
    email: row.email || APP_CONSTANTS.DEFAULT_COMPANY_EMAIL,
    defaultApprovedBy: row.defaultApprovedBy,
    defaultCommissionBps: row.defaultCommissionBps ?? DEFAULT_COMMISSION_BPS,
    updatedBy: row.updatedBy ?? undefined,
    updatedAt: row.updatedAt ?? undefined,
  }
}

const fetchCompanyProfileCached = unstable_cache(
  async (): Promise<CompanyProfile> => {
    const db = getDb()
    const [existing] = await db
      .select()
      .from(companyProfiles)
      .where(eq(companyProfiles.id, DEFAULT_COMPANY_PROFILE.id))

    if (existing) return mapCompanyProfileRow(existing)

    await db
      .insert(companyProfiles)
      .values({
        ...DEFAULT_COMPANY_PROFILE,
        updatedBy: null,
        updatedAt: null,
      })
      .onConflictDoNothing({ target: companyProfiles.id })

    const [created] = await db
      .select()
      .from(companyProfiles)
      .where(eq(companyProfiles.id, DEFAULT_COMPANY_PROFILE.id))

    return created ? mapCompanyProfileRow(created) : DEFAULT_COMPANY_PROFILE
  },
  ["arpms-company-profile"],
  { tags: [ARPMS_CACHE_TAGS.PORTFOLIO], revalidate: 300 }
)

export const getCompanyProfile = cache(async (): Promise<CompanyProfile> => {
  return fetchCompanyProfileCached()
})

export async function updateCompanyProfileFields(patch: {
  companyName: string
  shortCode: string
  tagline: string
  registrationNumber: string
  addressLine: string
  phone: string
  email: string
  defaultApprovedBy: string
  updatedBy: string
}): Promise<CompanyProfile> {
  await getCompanyProfile()
  const db = getDb()
  const nowIso = new Date().toISOString()
  const [updated] = await db
    .update(companyProfiles)
    .set({
      companyName: patch.companyName,
      shortCode: patch.shortCode,
      tagline: patch.tagline,
      registrationNumber: patch.registrationNumber,
      addressLine: patch.addressLine,
      phone: patch.phone,
      email: patch.email,
      defaultApprovedBy: patch.defaultApprovedBy,
      updatedBy: patch.updatedBy,
      updatedAt: nowIso,
    })
    .where(eq(companyProfiles.id, DEFAULT_COMPANY_PROFILE.id))
    .returning()

  return updated ? mapCompanyProfileRow(updated) : DEFAULT_COMPANY_PROFILE
}

export async function updateDefaultCommissionBps(
  defaultCommissionBps: number,
  updatedBy: string
): Promise<CompanyProfile> {
  await getCompanyProfile()
  const db = getDb()
  const nowIso = new Date().toISOString()
  const [updated] = await db
    .update(companyProfiles)
    .set({
      defaultCommissionBps,
      updatedBy,
      updatedAt: nowIso,
    })
    .where(eq(companyProfiles.id, DEFAULT_COMPANY_PROFILE.id))
    .returning()

  return updated ? mapCompanyProfileRow(updated) : DEFAULT_COMPANY_PROFILE
}

const fetchTaxYearsCached = unstable_cache(
  async () => findAllTaxYears(),
  ["arpms-tax-years"],
  { tags: [ARPMS_CACHE_TAGS.PORTFOLIO], revalidate: 300 }
)

const getCachedTaxYears = cache(fetchTaxYearsCached)

const fetchPortfolioDatasetCached = unstable_cache(
  async (activeTaxYearId: string) => {
    const taxYears = await fetchTaxYearsCached()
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
      companyProfile,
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
      fetchCompanyProfileCached(),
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
      companyProfile,
    }
  },
  ["arpms-portfolio-dataset"],
  { tags: [ARPMS_CACHE_TAGS.PORTFOLIO], revalidate: 300 }
)

const loadDatasetForTaxYearId = cache(async (activeTaxYearId: string) => {
  return fetchPortfolioDatasetCached(activeTaxYearId)
})

export const getPortfolioDataset = cache(async (taxYearId?: string) => {
  const taxYears = await getCachedTaxYears()
  const activeTaxYear =
    (taxYearId ? taxYears.find((y) => y.id === taxYearId) : undefined) ??
    pickActiveTaxYear(taxYears)
  return loadDatasetForTaxYearId(activeTaxYear?.id ?? "")
})
