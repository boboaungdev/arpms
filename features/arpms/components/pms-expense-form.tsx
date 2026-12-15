"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Banknote,
  Building2,
  Calendar,
  Check,
  ClipboardList,
  DoorOpen,
  FileText,
  MinusCircle,
  Store,
  Tag,
  X,
} from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import {
  createOperationalEntryAction,
  updateOperationalEntryAction,
} from "@/features/arpms/actions/compliance.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  OperationalEntry,
  Property,
  RentalUnit,
} from "@/features/arpms/types/domain"
import { getReferenceTodayIso } from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

const EXPENSE_CATEGORIES = [
  { value: "repairs", label: "Repairs" },
  { value: "maintenance", label: "Maintenance" },
  { value: "cleaning_gardening", label: "Cleaning / Gardening" },
  { value: "utilities", label: "Utilities" },
  { value: "insurance", label: "Insurance" },
  { value: "compliance", label: "Certificates / Compliance" },
  { value: "furnishings", label: "Furnishings" },
  { value: "management_fee", label: "Management Fee" },
  { value: "mortgage_finance", label: "Mortgage / Finance" },
  { value: "accounting_admin", label: "Accounting / Admin" },
  { value: "legal_police", label: "Legal" },
  { value: "general", label: "Other Expense" },
] as const

export function PmsExpenseForm({
  mode,
  existingEntry,
  properties,
  units,
  defaultPropertyId,
  defaultUnitId,
  cancelHref = "/ledger?type=expense",
  successRedirectHref = "/ledger?type=expense",
}: {
  mode: "create" | "edit"
  existingEntry?: OperationalEntry
  properties: Property[]
  units: RentalUnit[]
  defaultPropertyId?: string
  defaultUnitId?: string
  cancelHref?: string
  successRedirectHref?: string
}) {
  const router = useRouter()
  const { showToast } = useActionToast()

  const initialPropertyId =
    existingEntry?.propertyId ?? defaultPropertyId ?? ""
  const initialUnitChoice = existingEntry
    ? existingEntry.unitId || "WHOLE"
    : defaultUnitId
      ? defaultUnitId
      : ""

  const [selectedPropertyId, setSelectedPropertyId] =
    React.useState(initialPropertyId)
  const [unitChoice, setUnitChoice] = React.useState(initialUnitChoice)
  const [entryDate, setEntryDate] = React.useState(
    existingEntry?.entryDate ?? ""
  )
  const [amountVal, setAmountVal] = React.useState(
    existingEntry ? formatMajorInput(existingEntry.amountMinorGbp) : ""
  )
  const [titleVal, setTitleVal] = React.useState(existingEntry?.title ?? "")

  const propertyUnits = units.filter((u) => u.propertyId === selectedPropertyId)

  function handlePropertyChange(nextPropId: string) {
    setSelectedPropertyId(nextPropId)
    const stillValid = units.some(
      (u) => u.id === unitChoice && u.propertyId === nextPropId
    )
    if (!stillValid) setUnitChoice("")
  }

  const todayIso = getReferenceTodayIso()

  const parsedAmt = Number(amountVal)
  const validationError = !selectedPropertyId
    ? "Please choose a property address."
    : !unitChoice
      ? "Please choose a flat."
      : !/^\d{4}-\d{2}-\d{2}$/.test(entryDate)
        ? "Please choose a valid date."
        : entryDate > todayIso
          ? "Future dates are not allowed."
          : !Number.isFinite(parsedAmt) || parsedAmt <= 0
            ? "Enter an amount greater than 0."
            : titleVal.trim().length === 0
              ? "Please enter a description."
              : null

  const isFormValid = validationError === null

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      if (validationError) {
        return { ok: false, message: validationError }
      }
      const res =
        mode === "edit"
          ? await updateOperationalEntryAction(prev, fd)
          : await createOperationalEntryAction(prev, fd)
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
    <div className="border-4 border-red-700 bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 pb-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <MinusCircle className="size-6 text-red-700" />
          <span>{mode === "edit" ? "EDIT EXPENSE" : "+ ADD EXPENSE"}</span>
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
          {existingEntry ? (
            <input type="hidden" name="entryId" value={existingEntry.id} />
          ) : null}
          <input type="hidden" name="kind" value="expense" />
          <input
            type="hidden"
            name="unitId"
            value={unitChoice === "WHOLE" ? "" : unitChoice}
          />
          <input
            type="hidden"
            name="paymentMethod"
            value={existingEntry?.paymentMethod ?? "bank_transfer"}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-prop"
                icon={Building2}
                iconClassName="text-red-700"
              >
                Address (Property)
              </PmsFieldLabel>
              <select
                id="pms-exp-prop"
                name="propertyId"
                value={selectedPropertyId}
                onChange={(e) => handlePropertyChange(e.target.value)}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              >
                <option value="" disabled>
                  -- Choose Address --
                </option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.street}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-unit"
                icon={DoorOpen}
                iconClassName="text-red-700"
              >
                Flat
              </PmsFieldLabel>
              <select
                id="pms-exp-unit"
                value={unitChoice}
                onChange={(e) => setUnitChoice(e.target.value)}
                required
                disabled={!selectedPropertyId}
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900 disabled:bg-slate-100"
              >
                <option value="" disabled>
                  -- Choose Flat --
                </option>
                <option value="WHOLE">Whole Property (All Flats)</option>
                {propertyUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unitLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-date"
                icon={Calendar}
                iconClassName="text-blue-700"
              >
                Date
              </PmsFieldLabel>
              <input
                id="pms-exp-date"
                name="entryDate"
                type="date"
                max={todayIso}
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-slate-900"
              />
              {entryDate > todayIso ? (
                <p className="mt-1 text-sm font-bold text-red-700">
                  Future dates are not allowed.
                </p>
              ) : null}
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-cat"
                icon={Tag}
                iconClassName="text-amber-700"
              >
                Category
              </PmsFieldLabel>
              <select
                id="pms-exp-cat"
                name="category"
                defaultValue={existingEntry?.category ?? "repairs"}
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-amt"
                icon={Banknote}
                iconClassName="text-red-700"
              >
                Amount ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </PmsFieldLabel>
              <input
                id="pms-exp-amt"
                name="amountMajor"
                type="number"
                step="0.01"
                min="0.01"
                value={amountVal}
                onChange={(e) => setAmountVal(e.target.value)}
                placeholder="0.00"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-xl font-bold text-red-700"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-title"
                icon={ClipboardList}
                iconClassName="text-slate-700"
              >
                Description
              </PmsFieldLabel>
              <input
                id="pms-exp-title"
                name="title"
                value={titleVal}
                onChange={(e) => setTitleVal(e.target.value)}
                placeholder="e.g. Plumbing repair, Boiler service"
                minLength={1}
                maxLength={160}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-vendor"
                icon={Store}
                iconClassName="text-slate-600"
              >
                Paid To / Supplier (Optional)
              </PmsFieldLabel>
              <input
                id="pms-exp-vendor"
                name="holderOrVendor"
                defaultValue={existingEntry?.holderOrVendor ?? ""}
                placeholder="Optional"
                maxLength={140}
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>
          </div>

          <div>
            <PmsFieldLabel
              htmlFor="pms-exp-notes"
              icon={FileText}
              iconClassName="text-slate-600"
            >
              Notes
            </PmsFieldLabel>
            <textarea
              id="pms-exp-notes"
              name="notes"
              rows={2}
              maxLength={2000}
              defaultValue={existingEntry?.notes ?? ""}
              placeholder="Optional note..."
              className="mt-1.5 w-full border-2 border-slate-400 bg-white p-3 text-base text-slate-900"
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
              className="inline-flex h-13 w-full items-center justify-center gap-2 bg-red-700 px-6 text-lg font-bold text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-1"
            >
              <Check className="size-5" />
              {pending
                ? "SAVING..."
                : mode === "edit"
                  ? "SAVE CHANGES"
                  : "SAVE EXPENSE"}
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
