import { recordAuditLog } from "@/features/audit/services/audit.service"
import {
  deleteComplianceRecordById,
  deleteOperationalEntryById,
  findComplianceRecordById,
  findOperationalEntryById,
  insertComplianceRecord,
  insertOperationalEntry,
  markComplianceRecordRenewed,
  updateComplianceRecordFields,
  updateOperationalEntryFields,
} from "@/features/arpms/repositories/compliance.repository"
import {
  deletePropertyById,
  deleteUnitById,
  findAllProperties,
  findAllUnits,
  findPropertyById,
  findUnitById,
  getPropertyDeleteBlockers,
  getUnitDeleteBlockers,
  insertProperty,
  insertUnit,
  reorderPropertiesTx,
  reorderUnitsInPropertyTx,
  updatePropertyFields,
  updateUnitFields,
} from "@/features/arpms/repositories/properties.repository"
import {
  clearTenancyChargesOnDelete,
  convertFutureVoidChargesToTenancy,
  deleteRentPaymentById,
  findAllTaxYears,
  findRentPaymentById,
  findWeeklyChargesByTaxYear,
  insertRentPayment,
  markFutureChargesVoidForTenancy,
  updateRentPaymentFields,
} from "@/features/arpms/repositories/rent-ledger.repository"
import {
  getCompanyProfile,
  updateBusinessSettingsRule,
  updateCompanyProfileFields,
  updateDefaultCommissionBps,
} from "@/features/arpms/repositories/settings.repository"
import {
  closeActiveTenanciesForUnit,
  deleteTenancyById,
  findAllTenancies,
  findTenancyById,
  insertTenancy,
  updateTenancyFields,
} from "@/features/arpms/repositories/tenancies.repository"
import type {
  UpdateBusinessTaxSettingsInput,
  UpdateCompanyProfileInput,
  UpdateDefaultCommissionInput,
} from "@/features/arpms/schemas/automation.schema"
import type {
  CreateComplianceRecordInput,
  CreateOperationalEntryInput,
  UpdateComplianceRecordInput,
  UpdateOperationalEntryInput,
} from "@/features/arpms/schemas/compliance.schema"
import type {
  RecordRentPaymentInput,
  UpdateRentPaymentInput,
} from "@/features/arpms/schemas/payment.schema"
import type {
  CreatePropertyInput,
  CreateUnitInput,
  ReorderPropertiesInput,
  ReorderUnitsInput,
  UpdatePropertyInput,
  UpdateUnitInput,
} from "@/features/arpms/schemas/property.schema"
import type {
  MoveInTenancyInput,
  UpdateTenancyInput,
} from "@/features/arpms/schemas/tenancy.schema"
import type { ActionResult } from "@/features/arpms/types/actions"
import type { BillingCadence } from "@/features/arpms/types/domain"
import type { AuthUserDto } from "@/features/auth/types/auth.types"
import {
  getReferenceTodayIso,
  isValidIsoDate,
  snapToThursdayWcomm,
} from "@/lib/format/date"
import { formatMoneyFromGbp, parseMajorToMinor } from "@/lib/format/money"
import { createId } from "@/lib/utils"
import { formatDeleteBlockerWarning } from "./delete-guard"
import { getActiveTenancyForUnit } from "./ledger-math.service"

function buildUnitDisplayName(propertyName: string, unitLabel: string): string {
  const shortProp = propertyName.replace(
    / (Rd|St|Cres|Road|Street|Crescent)$/i,
    ""
  )
  return `${shortProp}, ${unitLabel}`
}

function computeAgreedCadenceMinor(
  weeklyRentMinorGbp: number,
  cadence: BillingCadence
): number | undefined {
  if (cadence === "pcm") return Math.round((weeklyRentMinorGbp * 52) / 12)
  if (cadence === "four_weekly") return weeklyRentMinorGbp * 4
  return undefined
}

function resolveUnitRentMinor(input: {
  monthlyRentMajor?: number
  weeklyRentMajor?: number
}): { weeklyMinor: number; monthlyMinor: number } {
  if (input.monthlyRentMajor !== undefined) {
    const monthlyMinor = parseMajorToMinor(input.monthlyRentMajor)
    const weeklyMinor = Math.max(1, Math.round((monthlyMinor * 12) / 52))
    return { weeklyMinor, monthlyMinor }
  }
  const weeklyMinor = parseMajorToMinor(input.weeklyRentMajor ?? 0)
  const monthlyMinor = Math.round((weeklyMinor * 52) / 12)
  return { weeklyMinor, monthlyMinor }
}

export async function recordRentPaymentService(
  input: RecordRentPaymentInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const [unit, allTaxYears, tenancies, companyProfile] = await Promise.all([
    findUnitById(input.unitId),
    findAllTaxYears(),
    findAllTenancies(),
    getCompanyProfile(),
  ])
  if (!unit) return { ok: false, message: "Unit not found." }
  if (allTaxYears.length === 0) {
    return { ok: false, message: "No tax year configured in database." }
  }

  const matchedByDate = allTaxYears.find(
    (ty) => input.paymentDate >= ty.startDate && input.paymentDate <= ty.endDate
  )
  const matchedByInput = input.taxYearId
    ? allTaxYears.find((ty) => ty.id === input.taxYearId)
    : undefined
  const resolvedTaxYear = matchedByDate ?? matchedByInput ?? allTaxYears[0]

  const amountMinorGbp = parseMajorToMinor(input.amountMajor)
  const commissionMinorGbp =
    input.commissionMajor !== undefined
      ? parseMajorToMinor(input.commissionMajor)
      : Math.round(
          (amountMinorGbp * companyProfile.defaultCommissionBps) / 10000
        )
  const netMinorGbp =
    input.netMajor !== undefined
      ? parseMajorToMinor(input.netMajor)
      : Math.max(0, amountMinorGbp - commissionMinorGbp)

  const wcomm =
    input.weekCommencing && isValidIsoDate(input.weekCommencing)
      ? input.weekCommencing
      : snapToThursdayWcomm(input.paymentDate)

  const charges = await findWeeklyChargesByTaxYear(resolvedTaxYear.id)

  const chargeForWeek = charges.find(
    (c) => c.unitId === unit.id && c.weekCommencing === wcomm
  )
  const activeTenancy = getActiveTenancyForUnit(tenancies, unit.id)
  const tenancyId = chargeForWeek?.tenancyId ?? activeTenancy?.id ?? null
  const paymentId = createId("pay")
  const referenceNo =
    input.referenceNo || `PAY-${Date.now().toString().slice(-5)}`

  await insertRentPayment({
    id: paymentId,
    taxYearId: resolvedTaxYear.id,
    unitId: unit.id,
    tenancyId,
    weekCommencing: wcomm,
    paymentDate: input.paymentDate,
    amountMinorGbp,
    commissionMinorGbp,
    netMinorGbp,
    paymentMethod: input.paymentMethod,
    payerType: input.payerType,
    referenceNo,
    notes: input.notes ?? "",
    createdBy: actor.username,
    createdAt: new Date().toISOString(),
  })

  await recordAuditLog({
    actor,
    action: "create",
    entityType: "payment",
    entityId: paymentId,
    entityLabel: `${unit.displayName} (${formatMoneyFromGbp(amountMinorGbp)})`,
    summary: `Recorded ${formatMoneyFromGbp(amountMinorGbp)} ${input.paymentMethod.replace("_", " ")} rent income for ${unit.displayName} (${input.paymentDate})`,
    metadata: {
      unitId: unit.id,
      amountMinorGbp,
      paymentDate: input.paymentDate,
      weekCommencing: wcomm,
      referenceNo,
    },
  })

  return {
    ok: true,
    message: `Recorded rent income for ${unit.displayName} on ${input.paymentDate}.`,
  }
}

export async function updateRentPaymentService(
  input: UpdateRentPaymentInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const [existing, unit, allTaxYears, tenancies, companyProfile] =
    await Promise.all([
      findRentPaymentById(input.paymentId),
      findUnitById(input.unitId),
      findAllTaxYears(),
      findAllTenancies(),
      getCompanyProfile(),
    ])
  if (!existing) return { ok: false, message: "Payment record not found." }
  if (!unit) return { ok: false, message: "Selected rental unit not found." }
  if (allTaxYears.length === 0) {
    return { ok: false, message: "No financial year configured in database." }
  }

  const matchedByDate = allTaxYears.find(
    (ty) => input.paymentDate >= ty.startDate && input.paymentDate <= ty.endDate
  )
  const resolvedTaxYear =
    matchedByDate ??
    allTaxYears.find((ty) => ty.id === existing.taxYearId) ??
    allTaxYears[0]

  const amountMinorGbp = parseMajorToMinor(input.amountMajor)
  const commissionMinorGbp =
    input.commissionMajor !== undefined
      ? parseMajorToMinor(input.commissionMajor)
      : Math.round(
          (amountMinorGbp * companyProfile.defaultCommissionBps) / 10000
        )
  const netMinorGbp =
    input.netMajor !== undefined
      ? parseMajorToMinor(input.netMajor)
      : Math.max(0, amountMinorGbp - commissionMinorGbp)
  const wcomm =
    input.weekCommencing && isValidIsoDate(input.weekCommencing)
      ? input.weekCommencing
      : snapToThursdayWcomm(input.paymentDate)

  const charges = await findWeeklyChargesByTaxYear(resolvedTaxYear.id)
  const chargeForWeek = charges.find(
    (c) => c.unitId === unit.id && c.weekCommencing === wcomm
  )
  const activeTenancy = getActiveTenancyForUnit(tenancies, unit.id)
  const tenancyId =
    chargeForWeek?.tenancyId ??
    activeTenancy?.id ??
    (unit.id === existing.unitId ? existing.tenancyId : null)

  const updated = await updateRentPaymentFields(existing.id, {
    taxYearId: resolvedTaxYear.id,
    unitId: unit.id,
    tenancyId,
    weekCommencing: wcomm,
    paymentDate: input.paymentDate,
    amountMinorGbp,
    commissionMinorGbp,
    netMinorGbp,
    paymentMethod: input.paymentMethod,
    payerType: input.payerType,
    referenceNo: input.referenceNo ?? existing.referenceNo,
    notes: input.notes ?? "",
    updatedBy: actor.username,
    updatedAt: new Date().toISOString(),
  })
  if (!updated) return { ok: false, message: "Could not update payment." }

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "payment",
    entityId: existing.id,
    entityLabel: `${unit.displayName} (${formatMoneyFromGbp(amountMinorGbp)})`,
    summary: `Updated rent payment on ${unit.displayName} (${input.paymentDate}, ${formatMoneyFromGbp(amountMinorGbp)})`,
    metadata: {
      previousAmountMinorGbp: existing.amountMinorGbp,
      nextAmountMinorGbp: amountMinorGbp,
      paymentDate: input.paymentDate,
    },
  })

  return {
    ok: true,
    message: `Updated rent payment for ${unit.displayName}.`,
  }
}

export async function deleteRentPaymentService(
  paymentId: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findRentPaymentById(paymentId)
  if (!existing) return { ok: false, message: "Payment record not found." }

  const unit = await findUnitById(existing.unitId)
  const removed = await deleteRentPaymentById(paymentId)
  if (!removed) return { ok: false, message: "Payment record not found." }

  const unitLabel = unit?.displayName ?? existing.unitId
  await recordAuditLog({
    actor,
    action: "delete",
    entityType: "payment",
    entityId: existing.id,
    entityLabel: `${unitLabel} (${formatMoneyFromGbp(existing.amountMinorGbp)})`,
    summary: `Deleted ${formatMoneyFromGbp(existing.amountMinorGbp)} payment receipt on ${unitLabel} (${existing.paymentDate})`,
    metadata: {
      amountMinorGbp: existing.amountMinorGbp,
      weekCommencing: existing.weekCommencing,
    },
  })

  return { ok: true, message: "Payment entry removed." }
}

export async function createPropertyService(
  input: CreatePropertyInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findAllProperties()
  const propId = createId("prop")
  const code = `PROP-${String(existing.length + 1).padStart(2, "0")}`
  const maxOrder = existing.reduce(
    (max, item) => Math.max(max, item.sortOrder ?? 0),
    0
  )

  const street = input.street ?? ""
  const city = input.city ?? ""
  const postcode = input.postcode ?? ""

  await insertProperty({
    id: propId,
    code,
    name: input.name,
    street,
    city,
    postcode,
    mortgageLender: input.mortgageLender ?? "",
    mortgageAmountMinorGbp: parseMajorToMinor(input.mortgageAmountMajor ?? 0),
    mortgageTerm: input.mortgageTerm ?? "",
    sortOrder: maxOrder + 1,
    notes: input.notes ?? "",
    createdBy: actor.username,
    updatedBy: actor.username,
  })

  const propDetails = [code, city, postcode].filter(Boolean).join(" · ")
  await recordAuditLog({
    actor,
    action: "create",
    entityType: "property",
    entityId: propId,
    entityLabel: input.name,
    summary: `Created property "${input.name}" (${propDetails})`,
  })

  return {
    ok: true,
    message: `Added property "${input.name}".`,
    extraId: propId,
  }
}

export async function updatePropertyService(
  input: UpdatePropertyInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findPropertyById(input.propertyId)
  if (!existing) return { ok: false, message: "Property not found." }

  const street = input.street !== undefined ? input.street : existing.street
  const city = input.city !== undefined ? input.city : existing.city
  const postcode =
    input.postcode !== undefined ? input.postcode : existing.postcode

  const updated = await updatePropertyFields(existing.id, {
    code: input.code?.trim() || existing.code,
    name: input.name,
    street,
    city,
    postcode,
    mortgageLender: input.mortgageLender ?? "",
    mortgageAmountMinorGbp:
      input.mortgageAmountMajor !== undefined
        ? parseMajorToMinor(input.mortgageAmountMajor)
        : (existing.mortgageAmountMinorGbp ?? 0),
    mortgageTerm: input.mortgageTerm ?? "",
    notes: input.notes ?? "",
    updatedBy: actor.username,
  })
  if (!updated) return { ok: false, message: "Property update failed." }

  if (updated.name !== existing.name) {
    const units = (await findAllUnits()).filter(
      (u) => u.propertyId === existing.id
    )
    await Promise.all(
      units.map((u) =>
        updateUnitFields(u.id, {
          displayName: buildUnitDisplayName(updated.name, u.unitLabel),
          updatedBy: actor.username,
        })
      )
    )
  }

  const locationSummary = [updated.street, updated.postcode]
    .filter(Boolean)
    .join(", ")
  await recordAuditLog({
    actor,
    action: "update",
    entityType: "property",
    entityId: updated.id,
    entityLabel: updated.name,
    summary: locationSummary
      ? `Updated property "${updated.name}" (${locationSummary})`
      : `Updated property "${updated.name}"`,
    metadata: { previousName: existing.name, nextName: updated.name },
  })

  return { ok: true, message: `Updated property "${updated.name}".` }
}

export async function deletePropertyService(
  propertyId: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findPropertyById(propertyId)
  if (!existing) return { ok: false, message: "Property not found." }

  const blockers = await getPropertyDeleteBlockers(propertyId)
  const warning = formatDeleteBlockerWarning(existing.name, blockers)
  if (warning) {
    return { ok: false, message: warning }
  }

  const deleted = await deletePropertyById(propertyId)
  if (!deleted) return { ok: false, message: "Property not found." }

  await recordAuditLog({
    actor,
    action: "delete",
    entityType: "property",
    entityId: existing.id,
    entityLabel: existing.name,
    summary: `Deleted property "${existing.name}" (${existing.code})`,
  })

  return {
    ok: true,
    message: `Removed property "${existing.name}".`,
  }
}

export async function createUnitService(
  input: CreateUnitInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const [property, allUnits] = await Promise.all([
    findPropertyById(input.propertyId),
    findAllUnits(),
  ])
  if (!property) return { ok: false, message: "Property not found." }

  const maxOrder = allUnits
    .filter((u) => u.propertyId === property.id)
    .reduce((max, item) => Math.max(max, item.sortOrder ?? 0), 0)

  const { weeklyMinor: weeklyRentMinorGbp, monthlyMinor } =
    resolveUnitRentMinor(input)
  const displayName = buildUnitDisplayName(property.name, input.unitLabel)
  const unitId = createId("unit")

  await insertUnit({
    id: unitId,
    propertyId: property.id,
    unitLabel: input.unitLabel,
    displayName,
    unitType: input.unitType,
    floor: input.floor,
    weeklyRentMinorGbp,
    sortOrder: maxOrder + 1,
    notes: input.notes ?? "",
    createdBy: actor.username,
    updatedBy: actor.username,
  })

  await recordAuditLog({
    actor,
    action: "create",
    entityType: "unit",
    entityId: unitId,
    entityLabel: displayName,
    summary: `Created ${input.unitType} "${displayName}" at ${formatMoneyFromGbp(monthlyMinor)}/month (PCM)`,
  })

  return {
    ok: true,
    message: `Added unit "${displayName}".`,
    extraId: unitId,
  }
}

export async function updateUnitService(
  input: UpdateUnitInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const [unit, property] = await Promise.all([
    findUnitById(input.unitId),
    findPropertyById(input.propertyId),
  ])
  if (!unit) return { ok: false, message: "Unit not found." }
  if (!property) return { ok: false, message: "Property not found." }

  const { weeklyMinor: weeklyRentMinorGbp, monthlyMinor } =
    resolveUnitRentMinor(input)
  const displayName = buildUnitDisplayName(property.name, input.unitLabel)

  await updateUnitFields(unit.id, {
    propertyId: property.id,
    unitLabel: input.unitLabel,
    displayName,
    unitType: input.unitType,
    floor: input.floor,
    weeklyRentMinorGbp,
    notes: input.notes ?? "",
    updatedBy: actor.username,
  })

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "unit",
    entityId: unit.id,
    entityLabel: displayName,
    summary: `Updated unit "${displayName}" (Monthly Rent ${formatMoneyFromGbp(monthlyMinor)} PCM)`,
    metadata: {
      previousDisplayName: unit.displayName,
      previousRentMinorGbp: unit.weeklyRentMinorGbp,
      nextRentMinorGbp: weeklyRentMinorGbp,
    },
  })

  return { ok: true, message: `Updated unit "${displayName}".` }
}

export async function deleteUnitService(
  unitId: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findUnitById(unitId)
  if (!existing) return { ok: false, message: "Unit not found." }

  const blockers = await getUnitDeleteBlockers(unitId)
  const warning = formatDeleteBlockerWarning(existing.displayName, blockers)
  if (warning) {
    return { ok: false, message: warning }
  }

  const deleted = await deleteUnitById(unitId)
  if (!deleted) return { ok: false, message: "Unit not found." }

  await recordAuditLog({
    actor,
    action: "delete",
    entityType: "unit",
    entityId: existing.id,
    entityLabel: existing.displayName,
    summary: `Deleted unit "${existing.displayName}"`,
  })

  return {
    ok: true,
    message: `Removed flat "${existing.unitLabel}".`,
  }
}

export async function reorderPropertiesService(
  input: ReorderPropertiesInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findAllProperties()
  const existingIds = new Set(existing.map((p) => p.id))
  const seen = new Set<string>()
  const cleanOrder: string[] = []
  for (const id of input.orderedIds) {
    if (existingIds.has(id) && !seen.has(id)) {
      seen.add(id)
      cleanOrder.push(id)
    }
  }
  for (const p of existing) {
    if (!seen.has(p.id)) cleanOrder.push(p.id)
  }

  if (cleanOrder.length === 0) {
    return { ok: false, message: "No valid properties found to reorder." }
  }

  await reorderPropertiesTx(cleanOrder, actor.username)

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "property",
    entityId: "portfolio-order",
    entityLabel: "Property Order",
    summary: `Updated display order for ${cleanOrder.length} properties`,
    metadata: { orderedIds: cleanOrder },
  })

  return { ok: true, message: "Saved property order." }
}

export async function reorderUnitsService(
  input: ReorderUnitsInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const [property, allUnits] = await Promise.all([
    findPropertyById(input.propertyId),
    findAllUnits(),
  ])
  if (!property) return { ok: false, message: "Property not found." }

  const propUnits = allUnits.filter((u) => u.propertyId === property.id)
  const validIds = new Set(propUnits.map((u) => u.id))
  const seen = new Set<string>()
  const cleanOrder: string[] = []
  for (const id of input.orderedUnitIds) {
    if (validIds.has(id) && !seen.has(id)) {
      seen.add(id)
      cleanOrder.push(id)
    }
  }
  for (const u of propUnits) {
    if (!seen.has(u.id)) cleanOrder.push(u.id)
  }

  if (cleanOrder.length === 0) {
    return { ok: false, message: "No valid flats found to reorder." }
  }

  await reorderUnitsInPropertyTx(property.id, cleanOrder, actor.username)

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "unit",
    entityId: property.id,
    entityLabel: property.name,
    summary: `Reordered ${cleanOrder.length} flats inside "${property.name}"`,
    metadata: { propertyId: property.id, orderedUnitIds: cleanOrder },
  })

  return { ok: true, message: `Saved flat order for ${property.name}.` }
}

export async function moveInTenancyService(
  input: MoveInTenancyInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const unit = await findUnitById(input.unitId)
  if (!unit) return { ok: false, message: "Unit not found." }

  const { weeklyMinor: weeklyRentMinorGbp, monthlyMinor } =
    resolveUnitRentMinor(input)
  const openingBalanceMinorGbp = parseMajorToMinor(input.openingBalanceMajor)
  const depositMinorGbp = parseMajorToMinor(input.depositMajor)

  const tenantNames = input.tenantNamesRaw
    .split(/[,&]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const displayName = tenantNames.join(" & ")

  await closeActiveTenanciesForUnit(unit.id, input.startDate, actor.username)

  const tenancyId = createId("ten")
  const cadence = input.billingCadence as BillingCadence
  const agreedPcmMinorGbp =
    input.monthlyRentMajor !== undefined
      ? monthlyMinor
      : computeAgreedCadenceMinor(weeklyRentMinorGbp, cadence)

  await insertTenancy({
    id: tenancyId,
    unitId: unit.id,
    tenantNames,
    displayName,
    status: "active",
    startDate: input.startDate,
    weeklyRentMinorGbp,
    billingCadence: cadence,
    agreedPcmMinorGbp,
    openingBalanceMinorGbp,
    depositMinorGbp,
    depositHolder: input.depositHolder || "Landlord Deposit",
    paymentSource: input.paymentSource,
    notes: input.notes ?? "",
    createdBy: actor.username,
    updatedBy: actor.username,
  })

  await updateUnitFields(unit.id, {
    weeklyRentMinorGbp,
    updatedBy: actor.username,
  })
  await convertFutureVoidChargesToTenancy(
    unit.id,
    input.startDate,
    tenancyId,
    weeklyRentMinorGbp
  )

  await recordAuditLog({
    actor,
    action: "create",
    entityType: "tenancy",
    entityId: tenancyId,
    entityLabel: `${displayName} (${unit.displayName})`,
    summary: `Moved in "${displayName}" to ${unit.displayName} starting ${input.startDate} at ${formatMoneyFromGbp(weeklyRentMinorGbp)}/wk`,
    metadata: { unitId: unit.id, depositMinorGbp },
  })

  return {
    ok: true,
    message: `Moved in "${displayName}" to ${unit.displayName}.`,
  }
}

export async function updateTenancyService(
  input: UpdateTenancyInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findTenancyById(input.tenancyId)
  if (!existing) return { ok: false, message: "Tenancy not found." }

  const rentChanged =
    input.monthlyRentMajor !== undefined || input.weeklyRentMajor !== undefined
  const resolvedRent = rentChanged ? resolveUnitRentMinor(input) : null
  const weeklyMinor = resolvedRent
    ? resolvedRent.weeklyMinor
    : existing.weeklyRentMinorGbp
  const cadence = (input.billingCadence ??
    existing.billingCadence) as BillingCadence
  const agreedPcmMinorGbp =
    input.monthlyRentMajor !== undefined && resolvedRent
      ? resolvedRent.monthlyMinor
      : rentChanged
        ? computeAgreedCadenceMinor(weeklyMinor, cadence)
        : existing.agreedPcmMinorGbp
  const depositMinor =
    input.depositMajor !== undefined
      ? parseMajorToMinor(input.depositMajor)
      : undefined

  const names = input.tenantNamesRaw
    .split(/[,&]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const displayName = names.join(" & ")

  const updated = await updateTenancyFields(existing.id, {
    tenantNames: names,
    displayName,
    status: input.status,
    startDate: input.startDate || existing.startDate,
    noticeLeaveDate: input.noticeLeaveDate || undefined,
    endDate: input.endDate || existing.endDate,
    weeklyRentMinorGbp: weeklyMinor,
    billingCadence: cadence,
    agreedPcmMinorGbp,
    paymentSource: input.paymentSource ?? existing.paymentSource,
    depositMinorGbp: depositMinor,
    depositHolder: input.depositHolder || existing.depositHolder,
    notes: input.notes ?? "",
    updatedBy: actor.username,
  })

  if (updated && updated.status !== "ended" && rentChanged) {
    await updateUnitFields(updated.unitId, {
      weeklyRentMinorGbp: weeklyMinor,
      updatedBy: actor.username,
    })
  }

  if (updated?.status === "ended" && updated.endDate) {
    await markFutureChargesVoidForTenancy(updated.id, updated.endDate)
  }

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "tenancy",
    entityId: existing.id,
    entityLabel: displayName,
    summary: `Updated tenancy "${displayName}" (${input.status}, ${formatMoneyFromGbp(weeklyMinor)}/wk)`,
    metadata: {
      previousStatus: existing.status,
      nextStatus: input.status,
      previousName: existing.displayName,
    },
  })

  return {
    ok: true,
    message: `Updated tenancy "${displayName}".`,
  }
}

export async function vacateUnitService(
  tenancyId: string,
  leaveDateIso: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const updated = await updateTenancyFields(tenancyId, {
    status: "ended",
    endDate: leaveDateIso,
    updatedBy: actor.username,
  })
  if (!updated) return { ok: false, message: "Tenancy not found." }

  await markFutureChargesVoidForTenancy(tenancyId, leaveDateIso)
  await recordAuditLog({
    actor,
    action: "vacate",
    entityType: "tenancy",
    entityId: updated.id,
    entityLabel: updated.displayName,
    summary: `Marked "${updated.displayName}" vacated effective ${leaveDateIso}`,
  })

  return {
    ok: true,
    message: `Marked "${updated.displayName}" vacated on ${leaveDateIso}. Future weeks will track as Void Loss.`,
  }
}

export async function deleteTenancyService(
  tenancyId: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findTenancyById(tenancyId)
  if (!existing) return { ok: false, message: "Tenancy not found." }

  await clearTenancyChargesOnDelete(tenancyId)
  const deleted = await deleteTenancyById(tenancyId)
  if (!deleted) return { ok: false, message: "Tenancy not found." }

  await recordAuditLog({
    actor,
    action: "delete",
    entityType: "tenancy",
    entityId: existing.id,
    entityLabel: existing.displayName,
    summary: `Deleted tenancy "${existing.displayName}" and reset linked weeks to Vacant`,
  })

  return { ok: true, message: `Removed tenancy "${existing.displayName}".` }
}

export async function createComplianceRecordService(
  input: CreateComplianceRecordInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const scopeCheck = await resolvePropertyAndUnitForEntry(
    input.propertyId,
    input.unitId
  )
  if (!scopeCheck.ok) return { ok: false, message: scopeCheck.message }
  if (!scopeCheck.propertyId) {
    return { ok: false, message: "Property is required for certificates." }
  }

  const costMinorGbp = parseMajorToMinor(input.costMajor)
  const recId = createId("comp")

  await insertComplianceRecord({
    id: recId,
    propertyId: scopeCheck.propertyId,
    unitId: scopeCheck.unitId,
    certType: input.certType,
    title: input.title,
    providerName: input.providerName,
    referenceNumber: input.referenceNumber,
    issueDate: input.issueDate,
    expiryDate: input.expiryDate,
    actionRequired: input.actionRequired,
    costMinorGbp,
    notes: input.notes ?? "",
    createdBy: actor.username,
    updatedBy: actor.username,
  })

  await recordAuditLog({
    actor,
    action: "create",
    entityType: "compliance",
    entityId: recId,
    entityLabel: input.title,
    summary: `Added compliance record "${input.title}" (expires ${input.expiryDate})`,
  })

  return { ok: true, message: `Saved certificate "${input.title}".` }
}

export async function updateComplianceRecordService(
  input: UpdateComplianceRecordInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findComplianceRecordById(input.recordId)
  if (!existing) return { ok: false, message: "Certificate not found." }

  const scopeCheck = await resolvePropertyAndUnitForEntry(
    input.propertyId,
    input.unitId
  )
  if (!scopeCheck.ok) return { ok: false, message: scopeCheck.message }
  if (!scopeCheck.propertyId) {
    return { ok: false, message: "Property is required for certificates." }
  }

  const costMinorGbp = parseMajorToMinor(input.costMajor)
  const updated = await updateComplianceRecordFields(existing.id, {
    propertyId: scopeCheck.propertyId,
    unitId: scopeCheck.unitId ?? null,
    certType: input.certType,
    title: input.title,
    providerName: input.providerName,
    referenceNumber: input.referenceNumber,
    issueDate: input.issueDate,
    expiryDate: input.expiryDate,
    actionRequired: Boolean(input.actionRequired),
    costMinorGbp,
    notes: input.notes ?? "",
    updatedBy: actor.username,
  })
  if (!updated) return { ok: false, message: "Could not update certificate." }

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "compliance",
    entityId: existing.id,
    entityLabel: input.title,
    summary: `Updated compliance certificate "${input.title}" (expires ${input.expiryDate})`,
  })

  return { ok: true, message: `Updated certificate "${input.title}".` }
}

export async function markComplianceRenewedService(
  recordId: string,
  newExpiryDate: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findComplianceRecordById(recordId)
  if (!existing) return { ok: false, message: "Record not found." }

  const today = getReferenceTodayIso()
  const ok = await markComplianceRecordRenewed(
    recordId,
    today,
    newExpiryDate,
    actor.username
  )
  if (!ok) return { ok: false, message: "Record not found." }

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "compliance",
    entityId: existing.id,
    entityLabel: existing.title,
    summary: `Renewed compliance "${existing.title}" until ${newExpiryDate}`,
  })

  return {
    ok: true,
    message: `Marked certificate renewed until ${newExpiryDate}.`,
  }
}

export async function deleteComplianceRecordService(
  recordId: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findComplianceRecordById(recordId)
  if (!existing) return { ok: false, message: "Record not found." }

  const ok = await deleteComplianceRecordById(recordId)
  if (!ok) return { ok: false, message: "Record not found." }

  await recordAuditLog({
    actor,
    action: "delete",
    entityType: "compliance",
    entityId: existing.id,
    entityLabel: existing.title,
    summary: `Deleted compliance certificate "${existing.title}"`,
  })

  return { ok: true, message: "Compliance certificate deleted." }
}

async function resolvePropertyAndUnitForEntry(
  propertyId?: string,
  unitId?: string
): Promise<
  | { ok: true; propertyId?: string; unitId?: string }
  | { ok: false; message: string }
> {
  if (!propertyId) {
    if (unitId) {
      return {
        ok: false,
        message: "Choose a property before selecting a flat.",
      }
    }
    return { ok: true, propertyId: undefined, unitId: undefined }
  }
  const property = await findPropertyById(propertyId)
  if (!property) {
    return { ok: false, message: "Selected property does not exist." }
  }
  if (!unitId) {
    return { ok: true, propertyId: property.id }
  }
  const unit = await findUnitById(unitId)
  if (!unit) {
    return { ok: false, message: "Selected unit does not exist." }
  }
  if (unit.propertyId !== property.id) {
    return {
      ok: false,
      message: "Selected unit does not belong to the chosen property.",
    }
  }
  return { ok: true, propertyId: property.id, unitId: unit.id }
}

export async function createOperationalEntryService(
  input: CreateOperationalEntryInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const scopeCheck = await resolvePropertyAndUnitForEntry(
    input.propertyId,
    input.unitId
  )
  if (!scopeCheck.ok) return { ok: false, message: scopeCheck.message }

  const amountMinorGbp =
    input.kind === "note" ? 0 : parseMajorToMinor(input.amountMajor)
  const entryId = createId("op")

  await insertOperationalEntry({
    id: entryId,
    propertyId: scopeCheck.propertyId,
    unitId: scopeCheck.unitId,
    entryDate: input.entryDate,
    kind: input.kind,
    category: input.category,
    title: input.title,
    amountMinorGbp,
    paymentMethod: input.paymentMethod,
    referenceNo: input.referenceNo || undefined,
    holderOrVendor: input.holderOrVendor || undefined,
    notes: input.notes ?? "",
    createdBy: actor.username,
    updatedBy: actor.username,
    createdAt: new Date().toISOString(),
  })

  await recordAuditLog({
    actor,
    action: "create",
    entityType: "operational_entry",
    entityId: entryId,
    entityLabel: input.title,
    summary: `Logged ${input.kind} "${input.title}" on ${input.entryDate}${amountMinorGbp > 0 ? ` (${formatMoneyFromGbp(amountMinorGbp)})` : ""}`,
    metadata: {
      kind: input.kind,
      category: input.category,
      entryDate: input.entryDate,
      amountMinorGbp,
      referenceNo: input.referenceNo || null,
    },
  })

  return {
    ok: true,
    message: `Saved ${input.kind} "${input.title}".`,
    extraId: entryId,
  }
}

export async function updateOperationalEntryService(
  input: UpdateOperationalEntryInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findOperationalEntryById(input.entryId)
  if (!existing) return { ok: false, message: "Transaction entry not found." }

  const scopeCheck = await resolvePropertyAndUnitForEntry(
    input.propertyId,
    input.unitId
  )
  if (!scopeCheck.ok) return { ok: false, message: scopeCheck.message }

  const amountMinorGbp =
    input.kind === "note" ? 0 : parseMajorToMinor(input.amountMajor)

  const updated = await updateOperationalEntryFields(existing.id, {
    propertyId: scopeCheck.propertyId ?? null,
    unitId: scopeCheck.unitId ?? null,
    entryDate: input.entryDate,
    kind: input.kind,
    category: input.category,
    title: input.title,
    amountMinorGbp,
    paymentMethod: input.paymentMethod,
    referenceNo: input.referenceNo || null,
    holderOrVendor: input.holderOrVendor || null,
    notes: input.notes ?? "",
    updatedBy: actor.username,
  })
  if (!updated) return { ok: false, message: "Could not update entry." }

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "operational_entry",
    entityId: existing.id,
    entityLabel: input.title,
    summary: `Updated ${input.kind} "${input.title}" (${input.entryDate}, ${formatMoneyFromGbp(amountMinorGbp)})`,
    metadata: {
      previousAmountMinorGbp: existing.amountMinorGbp,
      nextAmountMinorGbp: amountMinorGbp,
      previousKind: existing.kind,
      nextKind: input.kind,
    },
  })

  return { ok: true, message: `Updated ${input.kind} "${input.title}".` }
}

export async function deleteOperationalEntryService(
  entryId: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findOperationalEntryById(entryId)
  if (!existing) return { ok: false, message: "Entry not found." }

  const ok = await deleteOperationalEntryById(entryId)
  if (!ok) return { ok: false, message: "Entry not found." }

  await recordAuditLog({
    actor,
    action: "delete",
    entityType: "operational_entry",
    entityId: existing.id,
    entityLabel: existing.title,
    summary: `Deleted ${existing.kind} entry "${existing.title}" (${formatMoneyFromGbp(existing.amountMinorGbp)})`,
  })

  return { ok: true, message: "Financial record deleted." }
}

export async function updateBusinessTaxSettingsService(
  input: UpdateBusinessTaxSettingsInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const taxRateBps = Math.round(input.taxRatePct * 100)
  await updateBusinessSettingsRule({
    taxRateBps,
    arrearsAlertThresholdWeeks: input.arrearsAlertThresholdWeeks,
  })

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "automation",
    entityId: "auto-weekly-rent",
    entityLabel: "Business Tax & Alert Settings",
    summary: `Updated estimated tax reserve rate to ${input.taxRatePct.toFixed(1)}% and arrears alert threshold to ${input.arrearsAlertThresholdWeeks} weeks`,
    metadata: {
      taxRateBps,
      arrearsAlertThresholdWeeks: input.arrearsAlertThresholdWeeks,
    },
  })

  return {
    ok: true,
    message: `Saved tax reserve rate (${input.taxRatePct.toFixed(1)}%) and alert threshold.`,
  }
}

export async function updateCompanyProfileService(
  input: UpdateCompanyProfileInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const shortCode = input.shortCode.trim().toUpperCase()
  const updated = await updateCompanyProfileFields({
    companyName: input.companyName,
    shortCode,
    tagline: input.tagline || "Property Management & Accounts",
    registrationNumber: input.registrationNumber,
    addressLine: input.addressLine,
    phone: input.phone,
    email: input.email,
    defaultApprovedBy: input.defaultApprovedBy,
    updatedBy: actor.username,
  })

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "automation",
    entityId: "company-profile",
    entityLabel: updated.companyName,
    summary: `Updated company profile & A4 report letterhead for "${updated.companyName}" (${updated.shortCode})`,
    metadata: {
      companyName: updated.companyName,
      shortCode: updated.shortCode,
      registrationNumber: updated.registrationNumber || null,
    },
  })

  return {
    ok: true,
    message: `Saved company profile & report letterhead for "${updated.companyName}".`,
  }
}

export async function updateDefaultCommissionService(
  input: UpdateDefaultCommissionInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const defaultCommissionBps = Math.max(
    0,
    Math.min(10000, Math.round(input.commissionPct * 100))
  )
  await updateDefaultCommissionBps(defaultCommissionBps, actor.username)

  const pct = defaultCommissionBps / 100
  const pctLabel = Number.isInteger(pct) ? String(pct) : pct.toFixed(2)

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "automation",
    entityId: "default-commission",
    entityLabel: `Default Commission ${pctLabel}%`,
    summary: `Updated default income commission percentage to ${pctLabel}%`,
    metadata: {
      defaultCommissionBps,
      commissionPct: pct,
    },
  })

  return {
    ok: true,
    message: `Saved default commission rate (${pctLabel}%).`,
  }
}
