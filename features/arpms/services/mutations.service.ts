import { recordAuditLog } from "@/features/audit/services"
import {
  clearTenancyChargesOnDelete,
  closeActiveTenanciesForUnit,
  convertFutureVoidChargesToTenancy,
  deleteComplianceRecordById,
  deleteOperationalEntryById,
  deletePropertyById,
  deleteRentPaymentById,
  deleteTenancyById,
  deleteUnitById,
  findAllProperties,
  findAllTenancies,
  findAllUnits,
  findComplianceRecordById,
  findOperationalEntryById,
  findPropertyById,
  findRentPaymentById,
  findTenancyById,
  findUnitById,
  findWeeklyChargesByTaxYear,
  insertComplianceRecord,
  insertOperationalEntry,
  insertProperty,
  insertRentPayment,
  insertTenancy,
  insertUnit,
  markComplianceRecordRenewed,
  markFutureChargesVoidForTenancy,
  updatePropertyFields,
  updateTenancyFields,
  updateUnitFields,
} from "@/features/arpms/repositories"
import type {
  CreateComplianceRecordInput,
  CreateOperationalEntryInput,
  CreatePropertyInput,
  CreateUnitInput,
  MoveInTenancyInput,
  RecordRentPaymentInput,
  UpdatePropertyInput,
  UpdateTenancyInput,
  UpdateUnitInput,
} from "@/features/arpms/schemas"
import type { ActionResult, BillingCadence } from "@/features/arpms/types"
import type { AuthUserDto } from "@/features/auth/types"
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
  const unit = await findUnitById(input.unitId)
  if (!unit) return { ok: false, message: "Unit not found." }

  const amountMinorGbp = parseMajorToMinor(input.amountMajor)

  const wcomm =
    input.weekCommencing && isValidIsoDate(input.weekCommencing)
      ? input.weekCommencing
      : snapToThursdayWcomm(input.paymentDate)

  const [charges, tenancies] = await Promise.all([
    findWeeklyChargesByTaxYear(input.taxYearId),
    findAllTenancies(),
  ])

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
    taxYearId: input.taxYearId,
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
    summary: `Recorded ${formatMoneyFromGbp(amountMinorGbp)} ${input.paymentMethod.replace("_", " ")} payment for ${unit.displayName} (W.COMM ${wcomm})`,
    metadata: {
      unitId: unit.id,
      amountMinorGbp,
      weekCommencing: wcomm,
      referenceNo,
    },
  })

  return {
    ok: true,
    message: `Recorded rent payment for ${unit.displayName} (W.COMM ${wcomm}).`,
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
  const costMinorGbp = parseMajorToMinor(input.costMajor)
  const recId = createId("comp")

  await insertComplianceRecord({
    id: recId,
    propertyId: input.propertyId,
    unitId: input.unitId || undefined,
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

export async function createOperationalEntryService(
  input: CreateOperationalEntryInput,
  actor: AuthUserDto
): Promise<ActionResult> {
  const amountMinorGbp =
    input.kind === "note" ? 0 : parseMajorToMinor(input.amountMajor)
  const entryId = createId("op")

  await insertOperationalEntry({
    id: entryId,
    propertyId: input.propertyId,
    unitId: input.unitId || undefined,
    entryDate: input.entryDate,
    kind: input.kind,
    category: input.category,
    title: input.title,
    amountMinorGbp,
    referenceNo: input.referenceNo || undefined,
    holderOrVendor: input.holderOrVendor || undefined,
    notes: input.notes ?? "",
    createdBy: actor.username,
    createdAt: new Date().toISOString(),
  })

  await recordAuditLog({
    actor,
    action: "create",
    entityType: "operational_entry",
    entityId: entryId,
    entityLabel: input.title,
    summary: `Logged ${input.kind} "${input.title}"${amountMinorGbp > 0 ? ` (${formatMoneyFromGbp(amountMinorGbp)})` : ""}`,
  })

  return { ok: true, message: `Saved ${input.kind} "${input.title}".` }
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
    summary: `Deleted ${existing.kind} entry "${existing.title}"`,
  })

  return { ok: true, message: "Operational record deleted." }
}
