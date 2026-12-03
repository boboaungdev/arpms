import { recordAuditLog } from "@/features/audit/services/audit.service"
import {
  deleteComplianceRecordById,
  deleteOperationalEntryById,
  findComplianceRecordById,
  findOperationalEntryById,
  insertComplianceRecord,
  insertOperationalEntry,
  markComplianceRecordRenewed,
  updateOperationalEntryFields,
} from "@/features/arpms/repositories/compliance.repository"
import {
  deletePropertyById,
  deleteUnitById,
  findAllProperties,
  findAllUnits,
  findPropertyById,
  findUnitById,
  insertProperty,
  insertUnit,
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
} from "@/features/arpms/repositories/rent-ledger.repository"
import { updateBusinessSettingsRule } from "@/features/arpms/repositories/settings.repository"
import {
  closeActiveTenanciesForUnit,
  deleteTenancyById,
  findAllTenancies,
  findTenancyById,
  insertTenancy,
  updateTenancyFields,
} from "@/features/arpms/repositories/tenancies.repository"
import type { UpdateBusinessTaxSettingsInput } from "@/features/arpms/schemas/automation.schema"
import type {
  CreateComplianceRecordInput,
  CreateOperationalEntryInput,
  UpdateOperationalEntryInput,
} from "@/features/arpms/schemas/compliance.schema"
import type { RecordRentPaymentInput } from "@/features/arpms/schemas/payment.schema"
import type {
  CreatePropertyInput,
  CreateUnitInput,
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
import { isValidIsoDate, snapToThursdayWcomm } from "@/lib/format/date"
import { formatMoneyFromGbp, parseMajorToMinor } from "@/lib/format/money"
import { createId } from "@/lib/utils"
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

export async function recordRentPaymentService(
  input: RecordRentPaymentInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const [unit, allTaxYears, tenancies] = await Promise.all([
    findUnitById(input.unitId),
    findAllTaxYears(),
    findAllTenancies(),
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

  await insertProperty({
    id: propId,
    code,
    name: input.name,
    street: input.street,
    city: input.city,
    postcode: input.postcode,
    notes: input.notes ?? "",
    createdBy: actor.username,
    updatedBy: actor.username,
  })

  await recordAuditLog({
    actor,
    action: "create",
    entityType: "property",
    entityId: propId,
    entityLabel: input.name,
    summary: `Created property "${input.name}" (${code}, ${input.city} ${input.postcode})`,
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

  const updated = await updatePropertyFields(existing.id, {
    code: input.code?.trim() || existing.code,
    name: input.name,
    street: input.street,
    city: input.city,
    postcode: input.postcode,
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

  await recordAuditLog({
    actor,
    action: "update",
    entityType: "property",
    entityId: updated.id,
    entityLabel: updated.name,
    summary: `Updated property "${updated.name}" (${updated.street}, ${updated.postcode})`,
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

  const deleted = await deletePropertyById(propertyId)
  if (!deleted) return { ok: false, message: "Property not found." }

  await recordAuditLog({
    actor,
    action: "delete",
    entityType: "property",
    entityId: existing.id,
    entityLabel: existing.name,
    summary: `Deleted property "${existing.name}" (${existing.code}) and linked units/tenancies`,
  })

  return {
    ok: true,
    message: "Removed property and all associated units and tenancies.",
  }
}

export async function createUnitService(
  input: CreateUnitInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const property = await findPropertyById(input.propertyId)
  if (!property) return { ok: false, message: "Property not found." }

  const weeklyRentMinorGbp = parseMajorToMinor(input.weeklyRentMajor)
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
    summary: `Created ${input.unitType} "${displayName}" at ${formatMoneyFromGbp(weeklyRentMinorGbp)}/wk`,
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

  const weeklyRentMinorGbp = parseMajorToMinor(input.weeklyRentMajor)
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
    summary: `Updated unit "${displayName}" (weekly rate ${formatMoneyFromGbp(weeklyRentMinorGbp)})`,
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

  const deleted = await deleteUnitById(unitId)
  if (!deleted) return { ok: false, message: "Unit not found." }

  await recordAuditLog({
    actor,
    action: "delete",
    entityType: "unit",
    entityId: existing.id,
    entityLabel: existing.displayName,
    summary: `Deleted unit "${existing.displayName}" and associated tenancy/ledger records`,
  })

  return {
    ok: true,
    message: "Removed rental unit and linked tenancy/ledger records.",
  }
}

export async function moveInTenancyService(
  input: MoveInTenancyInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const unit = await findUnitById(input.unitId)
  if (!unit) return { ok: false, message: "Unit not found." }

  const weeklyRentMinorGbp = parseMajorToMinor(input.weeklyRentMajor)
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
  const agreedPcmMinorGbp = computeAgreedCadenceMinor(
    weeklyRentMinorGbp,
    cadence
  )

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

  const weeklyMinor =
    input.weeklyRentMajor !== undefined
      ? parseMajorToMinor(input.weeklyRentMajor)
      : existing.weeklyRentMinorGbp
  const cadence = (input.billingCadence ??
    existing.billingCadence) as BillingCadence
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
    agreedPcmMinorGbp: computeAgreedCadenceMinor(weeklyMinor, cadence),
    paymentSource: input.paymentSource ?? existing.paymentSource,
    depositMinorGbp: depositMinor,
    depositHolder: input.depositHolder || existing.depositHolder,
    notes: input.notes ?? "",
    updatedBy: actor.username,
  })

  if (
    updated &&
    updated.status !== "ended" &&
    input.weeklyRentMajor !== undefined
  ) {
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

export async function markComplianceRenewedService(
  recordId: string,
  newExpiryDate: string,
  actor: AuthUserDto
): Promise<ActionResult> {
  const existing = await findComplianceRecordById(recordId)
  if (!existing) return { ok: false, message: "Record not found." }

  const today = new Date().toISOString().slice(0, 10)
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
  propertyId: string,
  unitId?: string
): Promise<
  | { ok: true; propertyId: string; unitId?: string }
  | { ok: false; message: string }
> {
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

  return { ok: true, message: `Saved ${input.kind} "${input.title}".`, extraId: entryId }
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
    propertyId: scopeCheck.propertyId,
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
