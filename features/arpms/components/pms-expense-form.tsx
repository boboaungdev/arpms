"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, X } from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import {
  createOperationalEntryAction,
  updateOperationalEntryAction,
} from "@/features/arpms/actions/compliance.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  OperationalEntry,
  Property,
  RentalUnit,
} from "@/features/arpms/types/domain"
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

  const propertyUnits = units.filter((u) => u.propertyId === selectedPropertyId)

  function handlePropertyChange(nextPropId: string) {
    setSelectedPropertyId(nextPropId)
    const stillValid = units.some(
      (u) => u.id === unitChoice && u.propertyId === nextPropId
    )
    if (!stillValid) setUnitChoice("")
  }

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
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
        <h2 className="text-xl font-bold text-slate-900">
          {mode === "edit" ? "EDIT EXPENSE" : "+ ADD EXPENSE"}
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
              <label
                htmlFor="pms-exp-prop"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Address (Property)
              </label>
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
              <label
                htmlFor="pms-exp-unit"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Flat
              </label>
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
              <label
                htmlFor="pms-exp-date"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Date
              </label>
              <input
                id="pms-exp-date"
                name="entryDate"
                type="date"
                defaultValue={existingEntry?.entryDate ?? ""}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="pms-exp-cat"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Category
              </label>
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
              <label
                htmlFor="pms-exp-amt"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Amount ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </label>
              <input
                id="pms-exp-amt"
                name="amountMajor"
                type="number"
                step="0.01"
                min="0.01"
                defaultValue={
                  existingEntry
                    ? formatMajorInput(existingEntry.amountMinorGbp)
                    : ""
                }
                placeholder="0.00"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-xl font-bold text-red-700"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pms-exp-title"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Description
              </label>
              <input
                id="pms-exp-title"
                name="title"
                defaultValue={existingEntry?.title ?? ""}
                placeholder="e.g. Plumbing repair, Boiler service"
                minLength={1}
                maxLength={160}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="pms-exp-vendor"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Paid To / Supplier (Optional)
              </label>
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
            <label
              htmlFor="pms-exp-notes"
              className="block text-sm font-bold uppercase text-slate-700"
            >
              Notes
            </label>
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
              disabled={pending}
              className="inline-flex h-13 w-full items-center justify-center gap-2 bg-red-700 px-6 text-lg font-bold text-white transition-colors hover:bg-red-800 disabled:opacity-60 sm:flex-1"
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
              className="inline-flex h-13 w-full items-center justify-center bg-slate-200 px-6 text-lg font-bold text-slate-900 hover:bg-slate-300 sm:w-auto"
            >
              CANCEL
            </Link>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
