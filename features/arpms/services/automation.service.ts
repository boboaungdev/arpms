import { recordAuditLog } from "@/features/audit/services/audit.service"
import { findAllUnits } from "@/features/arpms/repositories/properties.repository"
import {
  findAllTaxYears,
  findWeeklyChargesByTaxYear,
  insertTaxYear,
  insertWeeklyCharges,
  updateTaxYearEndDate,
} from "@/features/arpms/repositories/rent-ledger.repository"
import {
  getPortfolioDataset,
  updateAutomationLastRun,
} from "@/features/arpms/repositories/settings.repository"
import {
  bulkUpdateOpeningBalances,
  findAllTenancies,
} from "@/features/arpms/repositories/tenancies.repository"
import type { WeeklyRentCharge } from "@/features/arpms/types/domain"
import type { AuthUserDto } from "@/features/auth/types/auth.types"
import {
  addWeeksIso,
  generateWeeklyThursdays,
  getFirstThursdayOfTaxYear,
} from "@/lib/format/date"
import {
  buildUnitSnapshotFromData,
  getActiveTenancyForUnit,
} from "./ledger-math.service"

export async function catchUpTaxYearWeeks(
  taxYearId: string,
  targetWeek = 52,
  actor?: AuthUserDto
): Promise<{ addedCount: number; weekTarget: number }> {
  const [taxYears, units, tenancies, existingCharges] = await Promise.all([
    findAllTaxYears(),
    findAllUnits(),
    findAllTenancies(),
    findWeeklyChargesByTaxYear(taxYearId),
  ])

  const taxYear = taxYears.find((y) => y.id === taxYearId)
  if (!taxYear) return { addedCount: 0, weekTarget: targetWeek }

  const clampedTarget = Math.min(52, Math.max(1, targetWeek))
  const thursdays = generateWeeklyThursdays(taxYear.startDate, clampedTarget)

  const existingByUnit = new Map<string, Set<number>>()
  for (const c of existingCharges) {
    const set = existingByUnit.get(c.unitId) ?? new Set<number>()
    set.add(c.weekNumber)
    existingByUnit.set(c.unitId, set)
  }

  const newCharges: WeeklyRentCharge[] = []
  for (const unit of units) {
    const unitWeeks = existingByUnit.get(unit.id) ?? new Set<number>()
    const activeTenancy = getActiveTenancyForUnit(tenancies, unit.id)

    for (let wk = 1; wk <= clampedTarget; wk++) {
      if (unitWeeks.has(wk)) continue
      newCharges.push({
        id: `chg-${unit.id}-${taxYearId}-w${wk}`,
        taxYearId,
        unitId: unit.id,
        tenancyId: activeTenancy ? activeTenancy.id : null,
        weekNumber: wk,
        weekCommencing: thursdays[wk - 1],
        expectedRentMinorGbp: activeTenancy
          ? activeTenancy.weeklyRentMinorGbp
          : unit.weeklyRentMinorGbp,
        isVoid: !activeTenancy,
      })
    }
  }

  if (newCharges.length > 0) {
    await insertWeeklyCharges(newCharges)
    await updateTaxYearEndDate(taxYearId, thursdays[clampedTarget - 1])
    await updateAutomationLastRun(new Date().toISOString())
  }

  if (actor) {
    await recordAuditLog({
      actor,
      action: "automation_run",
      entityType: "automation",
      entityId: taxYearId,
      entityLabel: taxYear.label,
      summary: `Generated ${newCharges.length} weekly rent charges for ${taxYear.label} through Week ${clampedTarget}`,
    })
  }

  return { addedCount: newCharges.length, weekTarget: clampedTarget }
}

export async function generateNextWeekCycle(
  taxYearId: string,
  actor?: AuthUserDto
): Promise<{
  addedCount: number
  weekNumber: number
  weekCommencing: string
}> {
  const [taxYears, existingCharges] = await Promise.all([
    findAllTaxYears(),
    findWeeklyChargesByTaxYear(taxYearId),
  ])
  const taxYear = taxYears.find((y) => y.id === taxYearId)
  if (!taxYear) {
    return { addedCount: 0, weekNumber: 1, weekCommencing: "" }
  }

  const maxWeek = Math.max(0, ...existingCharges.map((c) => c.weekNumber))
  const nextWeek = Math.min(52, maxWeek + 1)
  const res = await catchUpTaxYearWeeks(taxYearId, nextWeek, actor)
  const wcomm = addWeeksIso(taxYear.startDate, nextWeek - 1)
  return {
    addedCount: res.addedCount,
    weekNumber: nextWeek,
    weekCommencing: wcomm,
  }
}

export async function createAndRolloverTaxYear(
  startYear: number,
  initialWeeks = 4,
  actor?: AuthUserDto
): Promise<{ taxYearId: string; label: string; generatedCharges: number }> {
  const taxYearId = `fy-${startYear}-${String(startYear + 1).slice(-2)}`
  const startDate = getFirstThursdayOfTaxYear(startYear)
  const thursdays = generateWeeklyThursdays(startDate, 52)
  const label = `FY ${startYear}–${String(startYear + 1).slice(-2)}`

  const existingTaxYears = await findAllTaxYears()
  const existing = existingTaxYears.find((y) => y.id === taxYearId)
  if (existing) {
    const res = await catchUpTaxYearWeeks(existing.id, initialWeeks)
    return {
      taxYearId: existing.id,
      label: existing.label,
      generatedCharges: res.addedCount,
    }
  }

  const prevTaxYear = existingTaxYears.at(-1)
  const prevDataset = prevTaxYear
    ? await getPortfolioDataset(prevTaxYear.id)
    : null

  const balanceUpdates: Array<{
    tenancyId: string
    openingBalanceMinorGbp: number
  }> = []

  if (prevDataset && prevTaxYear) {
    const propMap = new Map(prevDataset.properties.map((p) => [p.id, p]))
    for (const unit of prevDataset.units) {
      const snap = buildUnitSnapshotFromData({
        unit,
        property: propMap.get(unit.propertyId)!,
        taxYear: prevTaxYear,
        tenancies: prevDataset.tenancies,
        weeklyCharges: prevDataset.weeklyCharges,
        rentPayments: prevDataset.rentPayments,
        complianceRecords: prevDataset.complianceRecords,
        operationalEntries: prevDataset.operationalEntries,
      })
      for (const ts of snap.tenancySummaries) {
        if (ts.tenancy.status !== "ended") {
          balanceUpdates.push({
            tenancyId: ts.tenancy.id,
            openingBalanceMinorGbp: ts.closingBalanceMinorGbp,
          })
        }
      }
    }
  }

  const weeksToGenerate = Math.min(52, Math.max(1, initialWeeks))
  await insertTaxYear({
    id: taxYearId,
    label,
    shortCode: `${String(startYear).slice(-2)}-${String(startYear + 1).slice(-2)}`,
    startDate,
    endDate: thursdays[weeksToGenerate - 1],
  })

  if (balanceUpdates.length > 0) {
    await bulkUpdateOpeningBalances(balanceUpdates)
  }

  const [units, tenancies] = await Promise.all([
    findAllUnits(),
    findAllTenancies(),
  ])

  const charges: WeeklyRentCharge[] = []
  for (const unit of units) {
    const activeTenancy = getActiveTenancyForUnit(tenancies, unit.id)
    for (let wk = 1; wk <= weeksToGenerate; wk++) {
      charges.push({
        id: `chg-${unit.id}-${taxYearId}-w${wk}`,
        taxYearId,
        unitId: unit.id,
        tenancyId: activeTenancy ? activeTenancy.id : null,
        weekNumber: wk,
        weekCommencing: thursdays[wk - 1],
        expectedRentMinorGbp: activeTenancy
          ? activeTenancy.weeklyRentMinorGbp
          : unit.weeklyRentMinorGbp,
        isVoid: !activeTenancy,
      })
    }
  }

  await insertWeeklyCharges(charges)
  await updateAutomationLastRun(new Date().toISOString())

  if (actor) {
    await recordAuditLog({
      actor,
      action: "automation_run",
      entityType: "tax_year",
      entityId: taxYearId,
      entityLabel: label,
      summary: `Rolled over to ${label} with ${charges.length} weekly charges`,
    })
  }

  return { taxYearId, label, generatedCharges: charges.length }
}
