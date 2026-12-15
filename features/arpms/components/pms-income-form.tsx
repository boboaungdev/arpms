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
import { GroupedUnitOptions } from "@/features/arpms/components/grouped-unit-options"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  Property,
  RentalUnit,
  RentPayment,
  Tenancy,
} from "@/features/arpms/types/domain"
import { formatMonthYear, getReferenceTodayIso } from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

export function PmsIncomeForm({
  mode,
  taxYearId,
  existingPayment,
  properties,
  units,
  tenancies,
  existingPayments = [],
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
  }>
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

  const [selectedPct, setSelectedPct] = React.useState<number | null>(
    mode === "create" ? APP_CONSTANTS.DEFAULT_COMMISSION_PCT : null
  )

  const initialAmtStr = existingPayment
    ? formatMajorInput(existingPayment.amountMinorGbp)
    : ""
  const initialCommStr = existingPayment
    ? formatMajorInput(existingPayment.commissionMinorGbp ?? 0)
    : ""
  const initialNetStr = existingPayment
    ? formatMajorInput(
        existingPayment.netMinorGbp ??
          Math.max(
            0,
            existingPayment.amountMinorGbp -
              (existingPayment.commissionMinorGbp ?? 0)
          )
      )
    : ""

  const [amountVal, setAmountVal] = React.useState(initialAmtStr)
  const [commissionVal, setCommissionVal] = React.useState(initialCommStr)
  const [netVal, setNetVal] = React.useState(initialNetStr)

  function recomputeNet(nextAmtStr: string, nextCommStr: string) {
    if (!nextAmtStr.trim()) {
      setNetVal("")
      return
    }
    const amt = Number(nextAmtStr) || 0
    const comm = Number(nextCommStr) || 0
    setNetVal(Math.max(0, amt - comm).toFixed(2))
  }

  function applyAmountChange(nextAmtStr: string) {
    setAmountVal(nextAmtStr)
    if (!nextAmtStr.trim()) {
      setCommissionVal("")
      setNetVal("")
      return
    }
    if (selectedPct !== null) {
      const amt = Number(nextAmtStr) || 0
      const nextComm = ((amt * selectedPct) / 100).toFixed(2)
      setCommissionVal(nextComm)
      recomputeNet(nextAmtStr, nextComm)
    } else {
      recomputeNet(nextAmtStr, commissionVal)
    }
  }

  const selectedUnit = selectedUnitId
    ? units.find((u) => u.id === selectedUnitId)
    : undefined
  const activeTenancy = tenancies.find(
    (t) =>
      t.unitId === selectedUnit?.id &&
      (t.status === "active" || t.status === "notice_given")
  )
  const paymentYm = paymentDate.slice(0, 7)
  const sameMonthExistingMinor =
    mode === "create" && selectedUnit && /^\d{4}-\d{2}$/.test(paymentYm)
      ? existingPayments
          .filter(
            (p) =>
              p.unitId === selectedUnit.id &&
              p.paymentDate.slice(0, 7) === paymentYm
          )
          .reduce((s, p) => s + p.amountMinorGbp, 0)
      : 0

  const todayIso = getReferenceTodayIso()

  const parsedAmt = Number(amountVal)
  const parsedComm = commissionVal.trim() === "" ? 0 : Number(commissionVal)
  const parsedNet =
    netVal.trim() === "" ? Math.max(0, parsedAmt - parsedComm) : Number(netVal)

  const validationError = !selectedUnitId
    ? "Please choose a flat."
    : !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)
      ? "Please choose a valid date."
      : paymentDate > todayIso
        ? "Future dates are not allowed."
        : !Number.isFinite(parsedAmt) || parsedAmt <= 0
          ? "Enter an amount greater than 0."
          : !Number.isFinite(parsedComm) || parsedComm < 0
            ? "Commission cannot be negative."
            : parsedComm > parsedAmt
              ? "Commission cannot exceed amount."
              : !Number.isFinite(parsedNet) || parsedNet < 0
                ? "Nett cannot be negative."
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

          {sameMonthExistingMinor > 0 ? (
            <div
              role="alert"
              className="flex items-center gap-2 border-2 border-amber-500 bg-amber-50 p-3 text-base font-semibold text-amber-900"
            >
              <AlertTriangle className="size-5 shrink-0 text-amber-600" />
              <span>
                Already recorded{" "}
                {APP_CONSTANTS.CURRENCY_SYMBOL}
                {(sameMonthExistingMinor / 100).toFixed(2)} for{" "}
                {selectedUnit?.unitLabel} in {formatMonthYear(paymentYm)}.
              </span>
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
              <select
                id="pms-inc-unit"
                name="unitId"
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              >
                <option value="" disabled>
                  -- Choose Flat &amp; Tenant --
                </option>
                <GroupedUnitOptions
                  properties={properties}
                  units={units}
                  formatUnitLabel={(u) => {
                    const ten = tenancies.find(
                      (t) => t.unitId === u.id && t.status !== "ended"
                    )
                    return `${u.unitLabel} ${ten ? `(${ten.displayName})` : "(Empty)"}`
                  }}
                />
              </select>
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
                Date
              </PmsFieldLabel>
              <input
                id="pms-inc-date"
                name="paymentDate"
                type="date"
                max={todayIso}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-slate-900"
              />
              {paymentDate > todayIso ? (
                <p className="mt-1 text-sm font-bold text-red-700">
                  Future dates are not allowed.
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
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
                onChange={(e) => applyAmountChange(e.target.value)}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-xl font-bold text-slate-900"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-inc-comm"
                icon={Percent}
                iconClassName="text-amber-700"
              >
                Commission ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </PmsFieldLabel>
              <input
                id="pms-inc-comm"
                name="commissionMajor"
                type="number"
                step="0.01"
                min="0"
                value={commissionVal}
                placeholder="0.00"
                onChange={(e) => {
                  setSelectedPct(null)
                  setCommissionVal(e.target.value)
                  recomputeNet(amountVal, e.target.value)
                }}
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-xl font-bold text-amber-700"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-inc-net"
                icon={Wallet}
                iconClassName="text-emerald-700"
              >
                Nett ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </PmsFieldLabel>
              <input
                id="pms-inc-net"
                name="netMajor"
                type="number"
                step="0.01"
                min="0"
                value={netVal}
                placeholder="0.00"
                onChange={(e) => setNetVal(e.target.value)}
                className="mt-1.5 h-12 w-full border-2 border-emerald-600 bg-emerald-50 px-3 font-mono text-xl font-bold text-emerald-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-sm font-bold uppercase text-slate-700">
              <Percent className="size-4 text-amber-700" />
              <span>Commission %:</span>
            </span>
            {APP_CONSTANTS.COMMISSION_PRESET_PCTS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => {
                  setSelectedPct(pct)
                  if (!amountVal.trim()) return
                  const amt = Number(amountVal) || 0
                  const nextComm = ((amt * pct) / 100).toFixed(2)
                  setCommissionVal(nextComm)
                  recomputeNet(amountVal, nextComm)
                }}
                className={`h-10 px-4 font-mono text-base font-bold transition-colors ${
                  selectedPct === pct
                    ? "bg-amber-600 text-white"
                    : "border-2 border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200"
                }`}
              >
                {pct}%
              </button>
            ))}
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
