import {
  closeActiveTenanciesForUnit,
  convertFutureVoidChargesToTenancy,
  deleteComplianceRecordById,
  deleteOperationalEntryById,
  deleteRentPaymentById,
  findAllProperties,
  findPropertyById,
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
  resetPortfolioDatabase,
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
  UpdateTenancyInput,
} from "@/features/arpms/schemas"
import type { ActionResult, BillingCadence } from "@/features/arpms/types"
import { getCurrencyContext } from "@/features/currency/repositories/currency.repository"
import { isValidIsoDate, snapToThursdayWcomm } from "@/lib/format/date"
import { convertMinorToGbp, parseMajorToMinor } from "@/lib/format/money"
import { createMockId } from "@/lib/mock-db/store"
import { getActiveTenancyForUnit } from "./ledger-math.service"
import { findAllTenancies } from "@/features/arpms/repositories"

export async function recordRentPaymentService(
  input: RecordRentPaymentInput
): Promise<ActionResult> {
  const unit = await findUnitById(input.unitId)
  if (!unit) return { ok: false, message: "Unit not found." }

  const { activeCurrency, fxRates } = await getCurrencyContext()
  const minorSelected = parseMajorToMinor(input.amountMajor)
  const amountMinorGbp = convertMinorToGbp(
    minorSelected,
    activeCurrency,
    fxRates
  )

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

  await insertRentPayment({
    id: createMockId("pay"),
    taxYearId: input.taxYearId,
    unitId: unit.id,
    tenancyId,
    weekCommencing: wcomm,
    paymentDate: input.paymentDate,
    amountMinorGbp,
    paymentMethod: input.paymentMethod,
    payerType: input.payerType,
    referenceNo:
      input.referenceNo || `PAY-${Date.now().toString().slice(-5)}`,
    notes: input.notes ?? "",
    createdAt: new Date().toISOString(),
  })

  return {
    ok: true,
    message: `Recorded rent payment for ${unit.displayName} (W.COMM ${wcomm}).`,
  }
}

export async function deleteRentPaymentService(
  paymentId: string
): Promise<ActionResult> {
  const removed = await deleteRentPaymentById(paymentId)
  return removed
    ? { ok: true, message: "Payment entry removed." }
    : { ok: false, message: "Payment record not found." }
}

export async function createPropertyService(
  input: CreatePropertyInput
): Promise<ActionResult> {
  const existing = await findAllProperties()
  const propId = createMockId("prop")
  await insertProperty({
    id: propId,
    code: `PROP-${String(existing.length + 1).padStart(2, "0")}`,
    name: input.name,
    street: input.street,
    city: input.city,
    postcode: input.postcode,
    notes: input.notes ?? "",
  })
  return {
    ok: true,
    message: `Added property "${input.name}".`,
    extraId: propId,
  }
}

export async function createUnitService(
  input: CreateUnitInput
): Promise<ActionResult> {
  const property = await findPropertyById(input.propertyId)
  if (!property) return { ok: false, message: "Property not found." }

  const { activeCurrency, fxRates } = await getCurrencyContext()
  const weeklyRentMinorGbp = convertMinorToGbp(
    parseMajorToMinor(input.weeklyRentMajor),
    activeCurrency,
    fxRates
  )

  const shortProp = property.name.replace(
    / (Rd|St|Cres|Road|Street|Crescent)$/i,
    ""
  )
  const displayName = `${shortProp}, ${input.unitLabel}`
  const unitId = createMockId("unit")

  await insertUnit({
    id: unitId,
    propertyId: property.id,
    unitLabel: input.unitLabel,
    displayName,
    unitType: input.unitType,
    floor: input.floor,
    weeklyRentMinorGbp,
    notes: input.notes ?? "",
  })

  return {
    ok: true,
    message: `Added unit "${displayName}".`,
    extraId: unitId,
  }
}

export async function moveInTenancyService(
  input: MoveInTenancyInput
): Promise<ActionResult> {
  const unit = await findUnitById(input.unitId)
  if (!unit) return { ok: false, message: "Unit not found." }

  const { activeCurrency, fxRates } = await getCurrencyContext()
  const weeklyRentMinorGbp = convertMinorToGbp(
    parseMajorToMinor(input.weeklyRentMajor),
    activeCurrency,
    fxRates
  )
  const openingBalanceMinorGbp = convertMinorToGbp(
    parseMajorToMinor(input.openingBalanceMajor),
    activeCurrency,
    fxRates
  )
  const depositMinorGbp = convertMinorToGbp(
    parseMajorToMinor(input.depositMajor),
    activeCurrency,
    fxRates
  )

  const tenantNames = input.tenantNamesRaw
    .split(/[,&]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const displayName = tenantNames.join(" & ")

  await closeActiveTenanciesForUnit(unit.id, input.startDate)

  const tenancyId = createMockId("ten")
  const agreedPcmMinorGbp =
    input.billingCadence === "pcm"
      ? Math.round((weeklyRentMinorGbp * 52) / 12)
      : input.billingCadence === "four_weekly"
        ? weeklyRentMinorGbp * 4
        : undefined

  await insertTenancy({
    id: tenancyId,
    unitId: unit.id,
    tenantNames,
    displayName,
    status: "active",
    startDate: input.startDate,
    weeklyRentMinorGbp,
    billingCadence: input.billingCadence as BillingCadence,
    agreedPcmMinorGbp,
    openingBalanceMinorGbp,
    depositMinorGbp,
    depositHolder: input.depositHolder || "Landlord Deposit",
    paymentSource: input.paymentSource,
    notes: input.notes ?? "",
  })

  await updateUnitFields(unit.id, { weeklyRentMinorGbp })
  await convertFutureVoidChargesToTenancy(
    unit.id,
    input.startDate,
    tenancyId,
    weeklyRentMinorGbp
  )

  return {
    ok: true,
    message: `Moved in "${displayName}" to ${unit.displayName}.`,
  }
}

export async function updateTenancyService(
  input: UpdateTenancyInput
): Promise<ActionResult> {
  const existing = await findTenancyById(input.tenancyId)
  if (!existing) return { ok: false, message: "Tenancy not found." }

  const { activeCurrency, fxRates } = await getCurrencyContext()
  const weeklyMinor =
    input.weeklyRentMajor !== undefined
      ? convertMinorToGbp(
          parseMajorToMinor(input.weeklyRentMajor),
          activeCurrency,
          fxRates
        )
      : undefined
  const depositMinor =
    input.depositMajor !== undefined
      ? convertMinorToGbp(
          parseMajorToMinor(input.depositMajor),
          activeCurrency,
          fxRates
        )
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
    noticeLeaveDate: input.noticeLeaveDate || undefined,
    endDate: input.endDate || existing.endDate,
    weeklyRentMinorGbp: weeklyMinor,
    depositMinorGbp: depositMinor,
    depositHolder: input.depositHolder || existing.depositHolder,
    notes: input.notes ?? "",
  })

  if (updated?.status === "ended" && updated.endDate) {
    await markFutureChargesVoidForTenancy(updated.id, updated.endDate)
  }

  return {
    ok: true,
    message: `Updated tenancy "${displayName}" (ledger continuity preserved).`,
  }
}

export async function vacateUnitService(
  tenancyId: string,
  leaveDateIso: string
): Promise<ActionResult> {
  const updated = await updateTenancyFields(tenancyId, {
    status: "ended",
    endDate: leaveDateIso,
  })
  if (!updated) return { ok: false, message: "Tenancy not found." }

  await markFutureChargesVoidForTenancy(tenancyId, leaveDateIso)
  return {
    ok: true,
    message: `Marked "${updated.displayName}" vacated on ${leaveDateIso}. Future weeks will track as Void Loss.`,
  }
}

export async function createComplianceRecordService(
  input: CreateComplianceRecordInput
): Promise<ActionResult> {
  const { activeCurrency, fxRates } = await getCurrencyContext()
  const costMinorGbp = convertMinorToGbp(
    parseMajorToMinor(input.costMajor),
    activeCurrency,
    fxRates
  )

  await insertComplianceRecord({
    id: createMockId("comp"),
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
  })

  return { ok: true, message: `Saved certificate "${input.title}".` }
}

export async function markComplianceRenewedService(
  recordId: string,
  newExpiryDate: string
): Promise<ActionResult> {
  const today = new Date().toISOString().slice(0, 10)
  const ok = await markComplianceRecordRenewed(recordId, today, newExpiryDate)
  return ok
    ? { ok: true, message: `Marked certificate renewed until ${newExpiryDate}.` }
    : { ok: false, message: "Record not found." }
}

export async function deleteComplianceRecordService(
  recordId: string
): Promise<ActionResult> {
  const ok = await deleteComplianceRecordById(recordId)
  return ok
    ? { ok: true, message: "Compliance certificate deleted." }
    : { ok: false, message: "Record not found." }
}

export async function createOperationalEntryService(
  input: CreateOperationalEntryInput
): Promise<ActionResult> {
  const { activeCurrency, fxRates } = await getCurrencyContext()
  const amountMinorGbp =
    input.kind === "note"
      ? 0
      : convertMinorToGbp(
          parseMajorToMinor(input.amountMajor),
          activeCurrency,
          fxRates
        )

  await insertOperationalEntry({
    id: createMockId("op"),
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
    createdAt: new Date().toISOString(),
  })

  return { ok: true, message: `Saved ${input.kind} "${input.title}".` }
}

export async function deleteOperationalEntryService(
  entryId: string
): Promise<ActionResult> {
  const ok = await deleteOperationalEntryById(entryId)
  return ok
    ? { ok: true, message: "Operational record deleted." }
    : { ok: false, message: "Entry not found." }
}

export async function resetPortfolioService(): Promise<ActionResult> {
  await resetPortfolioDatabase()
  return {
    ok: true,
    message: "Restored 24-unit FY 2020–21 ARPMS portfolio seed.",
  }
}
