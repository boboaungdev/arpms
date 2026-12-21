"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  Banknote,
  Calendar,
  Check,
  DoorOpen,
  FileText,
  Percent,
  PlusCircle,
  User,
  Wallet,
  X,
} from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import {
  recordRentPaymentAction,
  updateRentPaymentAction,
} from "@/features/arpms/actions/payment.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import { AppSelect } from "@/features/arpms/components/app-select"
import { buildGroupedUnitSelectGroups } from "@/features/arpms/components/grouped-unit-options"
import { PmsDateInput } from "@/features/arpms/components/pms-date-input"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  Property,
  RentalUnit,
  RentPayment,
  Tenancy,
} from "@/features/arpms/types/domain"
import { formatDisplayDate, getReferenceTodayIso } from "@/lib/format/date"
import { formatMajorInput, formatMoneyFromGbp } from "@/lib/format/money"

function formatPctLabel(bps: number): string {
  const pct = bps / 100
  return Number.isInteger(pct) ? String(pct) : String(Number(pct.toFixed(2)))
}

export function PmsIncomeForm({
  mode,
  taxYearId,
  existingPayment,
  properties,
  units,
  tenancies,
  existingPayments = [],
  defaultCommissionBps = APP_CONSTANTS.DEFAULT_COMMISSION_PCT * 100,
  defaultUnitId,
  cancelHref = "/ledger?type=income",
  successRedirectHref = "/ledger?type=income",
}: {
  mode: "create" | "edit"
  taxYearId: string
  existingPayment?: RentPayment
  properties: Property[]
  units: RentalUnit[]
  tenancies: Tenancy[]
  existingPayments?: Array<{
    id: string
    unitId: string
    paymentDate: string
    amountMinorGbp: number
    notes?: string
  }>
  defaultCommissionBps?: number
  defaultUnitId?: string
  cancelHref?: string
  successRedirectHref?: string
}) {
  const router = useRouter()
  const { showToast } = useActionToast()

  const initialUnitId = existingPayment?.unitId ?? defaultUnitId ?? ""
  const [selectedUnitId, setSelectedUnitId] = React.useState(initialUnitId)
  const [paymentDate, setPaymentDate] = React.useState(
    existingPayment?.paymentDate ?? ""
  )

  const initialAmtStr = existingPayment
    ? formatMajorInput(existingPayment.amountMinorGbp)
    : ""
  const [amountVal, setAmountVal] = React.useState(initialAmtStr)

  const selectedUnit = selectedUnitId
    ? units.find((u) => u.id === selectedUnitId)
    : undefined
  const activeTenancy = tenancies.find(
    (t) =>
      t.unitId === selectedUnit?.id &&
      (t.status === "active" || t.status === "notice_given")
  )
  const hasValidPaymentDate = /^\d{4}-\d{2}-\d{2}$/.test(paymentDate)
  const sameDateMatches =
    mode === "create" && selectedUnit && hasValidPaymentDate
      ? existingPayments.filter(
          (p) => p.unitId === selectedUnit.id && p.paymentDate === paymentDate
        )
      : []
  const sameDateExistingMinor = sameDateMatches.reduce(
    (s, p) => s + p.amountMinorGbp,
    0
  )
  const singleMatchNote =
    sameDateMatches.length === 1
      ? (sameDateMatches[0]?.notes?.trim() ?? "")
      : ""

  const todayIso = getReferenceTodayIso()

  const parsedAmt = Number(amountVal)
  const hasValidAmount =
    amountVal.trim() !== "" && Number.isFinite(parsedAmt) && parsedAmt > 0

  const preserveOriginalAmounts =
    mode === "edit" &&
    Boolean(existingPayment) &&
    amountVal.trim() === initialAmtStr

  const amtMinor = hasValidAmount ? Math.round(parsedAmt * 100) : 0
  const displayCommissionMinor = preserveOriginalAmounts
    ? (existingPayment?.commissionMinorGbp ?? 0)
    : hasValidAmount
      ? Math.round((amtMinor * defaultCommissionBps) / 10000)
      : 0
  const displayNetMinor = preserveOriginalAmounts
    ? (existingPayment?.netMinorGbp ??
      Math.max(
        0,
        (existingPayment?.amountMinorGbp ?? 0) -
          (existingPayment?.commissionMinorGbp ?? 0)
      ))
    : hasValidAmount
      ? Math.max(0, amtMinor - displayCommissionMinor)
      : 0

  const pctLabel = formatPctLabel(defaultCommissionBps)

  const validationError = !selectedUnitId
    ? "Please choose a flat."
    : !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)
      ? "Please choose a valid date."
      : paymentDate > todayIso
        ? "Future dates are not allowed."
        : !hasValidAmount
          ? "Enter an amount greater than 0."
          : null

  const isFormValid = validationError === null

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      if (validationError) {
        return { ok: false, message: validationError }
      }
      const res =
        mode === "edit"
          ? await updateRentPaymentAction(prev, fd)
          : await recordRentPaymentAction(prev, fd)
      if (res.ok) {
        showToast({ message: res.message })
        router.push(successRedirectHref)
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <div className="border-4 border-emerald-700 bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 pb-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <PlusCircle className="size-6 text-emerald-700" />
          <span>{mode === "edit" ? "EDIT INCOME" : "+ ADD INCOME"}</span>
        </h2>
        <Link
          href={cancelHref}
          className="inline-flex h-10 items-center gap-1.5 bg-slate-200 px-4 text-sm font-bold text-slate-900 hover:bg-slate-300"
        >
          <X className="size-4" />
          CANCEL
        </Link>
      </div>

      <form action={formAction}>
        <fieldset disabled={pending} className="space-y-5 disabled:opacity-65">
          {taxYearId ? (
            <input type="hidden" name="taxYearId" value={taxYearId} />
          ) : null}
          {existingPayment ? (
            <input type="hidden" name="paymentId" value={existingPayment.id} />
          ) : null}
          {preserveOriginalAmounts ? (
            <>
              <input
                type="hidden"
                name="commissionMajor"
                value={formatMajorInput(displayCommissionMinor)}
              />
              <input
                type="hidden"
                name="netMajor"
                value={formatMajorInput(displayNetMinor)}
              />
            </>
          ) : null}
          <input
            type="hidden"
            name="paymentMethod"
            value={existingPayment?.paymentMethod ?? "bank_transfer"}
          />
          <input
            type="hidden"
            name="payerType"
            value={existingPayment?.payerType ?? "tenant"}
          />

          {sameDateMatches.length > 0 ? (
            <div
              role="alert"
              className="flex items-start gap-2 border-2 border-amber-500 bg-amber-50 p-3 text-base font-semibold text-amber-900"
            >
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
              <div className="space-y-1">
                {sameDateMatches.length === 1 ? (
                  <>
                    <div>
                      Already recorded{" "}
                      {formatMoneyFromGbp(sameDateExistingMinor)} for{" "}
                      {selectedUnit?.unitLabel} on{" "}
                      {formatDisplayDate(paymentDate)}.
                    </div>
                    {singleMatchNote ? (
                      <div className="text-sm font-medium text-amber-800">
                        Note: {singleMatchNote}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <>
                    <div>
                      {sameDateMatches.length} records totaling{" "}
                      {formatMoneyFromGbp(sameDateExistingMinor)} already saved
                      for {selectedUnit?.unitLabel} on{" "}
                      {formatDisplayDate(paymentDate)}:
                    </div>
                    <ul className="list-disc space-y-0.5 pl-5 text-sm font-medium text-amber-900">
                      {sameDateMatches.map((p) => {
                        const note = p.notes?.trim()
                        return (
                          <li key={p.id}>
                            <span className="font-mono font-bold">
                              {formatMoneyFromGbp(p.amountMinorGbp)}
                            </span>
                            {note ? (
                              <span className="text-amber-800"> — {note}</span>
                            ) : null}
                          </li>
                        )
                      })}
                    </ul>
                  </>
                )}
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-inc-unit"
                icon={DoorOpen}
                iconClassName="text-emerald-700"
              >
                Flat &amp; Tenant
              </PmsFieldLabel>
              <AppSelect
                id="pms-inc-unit"
                name="unitId"
                value={selectedUnitId}
                onValueChange={setSelectedUnitId}
                required
                size="pms"
                placeholder="-- Choose Flat & Tenant --"
                leadingIcon={<DoorOpen className="size-4 text-emerald-700" />}
                wrapperClassName="mt-1.5"
                groups={buildGroupedUnitSelectGroups(
                  properties,
                  units,
                  (u) => {
                    const ten = tenancies.find(
                      (t) => t.unitId === u.id && t.status !== "ended"
                    )
                    return `${u.unitLabel} ${ten ? `(${ten.displayName})` : "(Empty)"}`
                  },
                  <DoorOpen className="size-4 text-emerald-700" />
                )}
              />
              <div className="mt-1.5 flex items-center gap-1.5 text-base font-bold text-blue-700">
                <User className="size-4 shrink-0" />
                <span>
                  {selectedUnit
                    ? `Tenant: ${activeTenancy ? activeTenancy.displayName : "Empty"}`
                    : "Please choose a flat"}
                </span>
              </div>
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-inc-date"
                icon={Calendar}
                iconClassName="text-blue-700"
              >
                Date (DD/MM/YYYY)
              </PmsFieldLabel>
              <div className="mt-1.5">
                <PmsDateInput
                  id="pms-inc-date"
                  name="paymentDate"
                  value={paymentDate}
                  onChange={setPaymentDate}
                  disableFuture
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-inc-amt"
                icon={Banknote}
                iconClassName="text-emerald-700"
              >
                Amount ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </PmsFieldLabel>
              <input
                id="pms-inc-amt"
                name="amountMajor"
                type="number"
                step="0.01"
                min="0.01"
                value={amountVal}
                placeholder="0.00"
                onChange={(e) => setAmountVal(e.target.value)}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-xl font-bold text-slate-900"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-inc-notes"
                icon={FileText}
                iconClassName="text-slate-600"
              >
                Notes
              </PmsFieldLabel>
              <input
                id="pms-inc-notes"
                name="notes"
                type="text"
                maxLength={2000}
                defaultValue={existingPayment?.notes ?? ""}
                placeholder="Optional notes"
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 bg-slate-50 px-4 py-3 text-base">
            <div className="flex items-center gap-2 font-bold text-slate-700">
              <Percent className="size-4 shrink-0 text-amber-700" />
              <span>
                {preserveOriginalAmounts
                  ? "Commission:"
                  : `Commission (${pctLabel}%):`}
              </span>
              <span className="font-mono text-lg font-bold text-amber-700 tabular-nums">
                {formatMoneyFromGbp(displayCommissionMinor)}
              </span>
            </div>

            <div className="flex items-center gap-2 font-bold text-slate-800">
              <Wallet className="size-4 shrink-0 text-emerald-700" />
              <span>Nett:</span>
              <span className="font-mono text-xl font-bold text-emerald-700 tabular-nums">
                {formatMoneyFromGbp(displayNetMinor)}
              </span>
            </div>
          </div>

          {state?.message && !state.ok ? (
            <div className="border-2 border-red-600 bg-red-50 p-3 text-base font-bold text-red-700">
              {state.message}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              disabled={pending || !isFormValid}
              className="inline-flex h-13 w-full items-center justify-center gap-2 bg-emerald-700 px-6 text-lg font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-1"
            >
              <Check className="size-5" />
              {pending
                ? "SAVING..."
                : mode === "edit"
                  ? "SAVE CHANGES"
                  : "SAVE INCOME"}
            </button>
            <Link
              href={cancelHref}
              className="inline-flex h-13 w-full items-center justify-center gap-1.5 bg-slate-200 px-6 text-lg font-bold text-slate-900 hover:bg-slate-300 sm:w-auto"
            >
              <X className="size-5" />
              CANCEL
            </Link>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
