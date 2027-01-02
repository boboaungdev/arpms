"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  Armchair,
  ArrowUpRight,
  Banknote,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ClipboardList,
  CreditCard,
  DoorOpen,
  FileCheck,
  FileText,
  Flame,
  Hammer,
  Landmark,
  MinusCircle,
  PlusCircle,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  UserCheck,
  Wrench,
  X,
  Zap,
} from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import {
  createOperationalEntryAction,
  updateOperationalEntryAction,
} from "@/features/arpms/actions/compliance.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import {
  AppSelect,
  type AppSelectGroup,
} from "@/features/arpms/components/app-select"
import { PmsDateInput } from "@/features/arpms/components/pms-date-input"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  OperationalEntry,
  Property,
  RentalUnit,
} from "@/features/arpms/types/domain"
import { formatDisplayDate, getReferenceTodayIso } from "@/lib/format/date"
import { formatMajorInput, formatMoneyFromGbp } from "@/lib/format/money"

const OTHER_PAYEE_SENTINEL = "__other__"
const NON_PROPERTY_SENTINEL = APP_CONSTANTS.NON_PROPERTY_SCOPE_ID
const WHOLE_PROPERTY_SENTINEL = "WHOLE"
const MISC_FLAT_SENTINEL = "MISC"

const EXPENSE_CATEGORIES = [
  {
    value: "business_tax",
    label: "Tax (Business)",
    icon: <Landmark className="size-4 text-red-700" />,
  },
  {
    value: "bank_expenses",
    label: "Bank Expenses",
    icon: <CreditCard className="size-4 text-blue-700" />,
  },
  {
    value: "misc_expenses",
    label: "Misc Expenses",
    icon: <Tag className="size-4 text-slate-700" />,
  },
  {
    value: "directors_loan_repaid",
    label: "Director's Loan Repaid",
    icon: <ArrowUpRight className="size-4 text-purple-700" />,
  },
  {
    value: "repairs",
    label: "Repairs",
    icon: <Wrench className="size-4 text-amber-700" />,
  },
  {
    value: "maintenance",
    label: "Maintenance",
    icon: <Hammer className="size-4 text-amber-700" />,
  },
  {
    value: "cleaning_gardening",
    label: "Cleaning / Gardening",
    icon: <Sparkles className="size-4 text-emerald-700" />,
  },
  {
    value: "utilities",
    label: "Utilities",
    icon: <Zap className="size-4 text-blue-700" />,
  },
  {
    value: "insurance",
    label: "Insurance",
    icon: <ShieldCheck className="size-4 text-blue-700" />,
  },
  {
    value: "compliance",
    label: "Certificates / Compliance",
    icon: <FileCheck className="size-4 text-indigo-700" />,
  },
  {
    value: "furnishings",
    label: "Furnishings",
    icon: <Armchair className="size-4 text-slate-700" />,
  },
  {
    value: "management_fee",
    label: "Management Fee",
    icon: <Briefcase className="size-4 text-purple-700" />,
  },
  {
    value: "mortgage_finance",
    label: "Mortgage / Finance",
    icon: <Landmark className="size-4 text-slate-700" />,
  },
  {
    value: "accounting_admin",
    label: "Accounting / Admin",
    icon: <FileText className="size-4 text-slate-700" />,
  },
  {
    value: "legal_police",
    label: "Legal",
    icon: <Scale className="size-4 text-red-700" />,
  },
  {
    value: "general",
    label: "Other Expense",
    icon: <Tag className="size-4 text-slate-600" />,
  },
] as const

function getPayeePresetIcon(name: string): React.ReactNode {
  if (name === "HMRC / Tax") return <Landmark className="size-4 text-red-700" />
  if (name === "Bank") return <CreditCard className="size-4 text-blue-700" />
  if (name === "Director")
    return <UserCheck className="size-4 text-purple-700" />
  if (name === "Agent") return <UserCheck className="size-4 text-blue-700" />
  if (name === "Plumber" || name === "Hardware / Supplies") {
    return <Wrench className="size-4 text-amber-700" />
  }
  if (name === "Electrician" || name === "Utilities (Gas / Electric / Water)") {
    return <Zap className="size-4 text-blue-700" />
  }
  if (name === "Gas Engineer") {
    return <Flame className="size-4 text-red-700" />
  }
  if (name === "Handyman / Builder") {
    return <Hammer className="size-4 text-amber-700" />
  }
  if (name === "Cleaner / Gardener") {
    return <Sparkles className="size-4 text-emerald-700" />
  }
  if (name === "Council" || name === "Mortgage / Lender") {
    return <Landmark className="size-4 text-slate-700" />
  }
  if (name === "Insurance") {
    return <ShieldCheck className="size-4 text-blue-700" />
  }
  if (name === "Letting / Management Fee") {
    return <Briefcase className="size-4 text-purple-700" />
  }
  if (name === "Solicitor / Accountant") {
    return <Scale className="size-4 text-slate-700" />
  }
  return <ShoppingBag className="size-4 text-slate-600" />
}

export function PmsExpenseForm({
  mode,
  existingEntry,
  properties,
  units,
  existingEntries = [],
  defaultPropertyId,
  defaultUnitId,
  cancelHref = "/ledger?type=expense",
  successRedirectHref = "/ledger?type=expense",
}: {
  mode: "create" | "edit"
  existingEntry?: OperationalEntry
  properties: Property[]
  units: RentalUnit[]
  existingEntries?: OperationalEntry[]
  defaultPropertyId?: string
  defaultUnitId?: string
  cancelHref?: string
  successRedirectHref?: string
}) {
  const router = useRouter()
  const { showToast } = useActionToast()

  const defaultUnitPropId = defaultUnitId
    ? units.find((u) => u.id === defaultUnitId)?.propertyId
    : undefined
  const initialPropertyId = existingEntry
    ? (existingEntry.propertyId ?? NON_PROPERTY_SENTINEL)
    : (defaultPropertyId ?? defaultUnitPropId ?? "")
  const initialUnitChoice = existingEntry
    ? existingEntry.propertyId
      ? existingEntry.unitId || WHOLE_PROPERTY_SENTINEL
      : MISC_FLAT_SENTINEL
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

  const { payeeGroups, matchedInitialPayee } = React.useMemo(() => {
    const presetMap = new Map<string, string>(
      APP_CONSTANTS.EXPENSE_PAYEE_PRESETS.map((p) => [p.toLowerCase(), p])
    )
    const savedPayees: string[] = []
    const seenSaved = new Set<string>()

    const sources = existingEntry?.holderOrVendor
      ? [...existingEntries, existingEntry]
      : existingEntries

    for (const entry of sources) {
      const raw = entry.holderOrVendor?.trim()
      if (!raw) continue
      const lower = raw.toLowerCase()
      if (presetMap.has(lower) || seenSaved.has(lower)) continue
      seenSaved.add(lower)
      savedPayees.push(raw)
    }
    savedPayees.sort((a, b) => a.localeCompare(b))

    const groups: AppSelectGroup[] = [
      {
        label: "Common Payees",
        options: APP_CONSTANTS.EXPENSE_PAYEE_PRESETS.map((name) => ({
          value: name,
          label: name,
          icon: getPayeePresetIcon(name),
        })),
      },
    ]

    if (savedPayees.length > 0) {
      groups.push({
        label: "Saved Payees",
        options: savedPayees.map((name) => ({
          value: name,
          label: name,
          icon: <Store className="size-4 text-slate-600" />,
        })),
      })
    }

    groups.push({
      label: "Custom",
      options: [
        {
          value: OTHER_PAYEE_SENTINEL,
          label: "+ Other (Type Custom Name)",
          icon: <PlusCircle className="size-4 text-emerald-700" />,
        },
      ],
    })

    const initialRaw = existingEntry?.holderOrVendor?.trim() ?? ""
    const initialLower = initialRaw.toLowerCase()
    const resolvedInitial = initialRaw
      ? (presetMap.get(initialLower) ?? initialRaw)
      : ""

    return {
      payeeGroups: groups,
      matchedInitialPayee: resolvedInitial,
    }
  }, [existingEntries, existingEntry])

  const [payeeChoice, setPayeeChoice] = React.useState(matchedInitialPayee)
  const [customPayee, setCustomPayee] = React.useState("")
  const resolvedPayee =
    payeeChoice === OTHER_PAYEE_SENTINEL ? customPayee.trim() : payeeChoice

  const propertyUnits = units.filter((u) => u.propertyId === selectedPropertyId)
  const propMap = new Map(properties.map((p) => [p.id, p]))
  const unitMap = new Map(units.map((u) => [u.id, u]))

  function handlePropertyChange(nextPropId: string) {
    setSelectedPropertyId(nextPropId)
    if (nextPropId === NON_PROPERTY_SENTINEL) {
      setUnitChoice(MISC_FLAT_SENTINEL)
      return
    }
    const stillValid = units.some(
      (u) => u.id === unitChoice && u.propertyId === nextPropId
    )
    if (!stillValid && unitChoice !== WHOLE_PROPERTY_SENTINEL) {
      setUnitChoice("")
    }
  }

  const isNonProperty = selectedPropertyId === NON_PROPERTY_SENTINEL
  const todayIso = getReferenceTodayIso()
  const hasValidEntryDate = /^\d{4}-\d{2}-\d{2}$/.test(entryDate)

  const sameDateMatches =
    mode === "create" && hasValidEntryDate
      ? existingEntries
          .filter((e) => e.kind === "expense" && e.entryDate === entryDate)
          .sort((a, b) => {
            const score = (e: OperationalEntry) => {
              if (isNonProperty) return !e.propertyId && !e.unitId ? 2 : 0
              if (e.propertyId !== selectedPropertyId) return 0
              if (
                unitChoice === WHOLE_PROPERTY_SENTINEL ||
                unitChoice === MISC_FLAT_SENTINEL
              ) {
                return !e.unitId ? 2 : 1
              }
              return e.unitId === unitChoice ? 2 : 1
            }
            return score(b) - score(a)
          })
      : []
  const sameDateExistingMinor = sameDateMatches.reduce(
    (s, e) => s + e.amountMinorGbp,
    0
  )

  const parsedAmt = Number(amountVal)
  const validationError = !selectedPropertyId
    ? "Please choose a property address."
    : !unitChoice
      ? "Please choose a flat."
      : !hasValidEntryDate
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
            name="propertyId"
            value={isNonProperty ? "" : selectedPropertyId}
          />
          <input
            type="hidden"
            name="unitId"
            value={
              isNonProperty ||
              unitChoice === WHOLE_PROPERTY_SENTINEL ||
              unitChoice === MISC_FLAT_SENTINEL
                ? ""
                : unitChoice
            }
          />
          <input type="hidden" name="holderOrVendor" value={resolvedPayee} />
          <input
            type="hidden"
            name="paymentMethod"
            value={existingEntry?.paymentMethod ?? "bank_transfer"}
          />

          {sameDateMatches.length > 0 ? (
            <div
              role="alert"
              className="flex items-start gap-2 border-2 border-amber-500 bg-amber-50 p-3 text-base font-semibold text-amber-900"
            >
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <div>
                  {sameDateMatches.length === 1
                    ? `Already recorded ${formatMoneyFromGbp(sameDateExistingMinor)} on ${formatDisplayDate(entryDate)}:`
                    : `${sameDateMatches.length} expenses totaling ${formatMoneyFromGbp(sameDateExistingMinor)} already recorded on ${formatDisplayDate(entryDate)}:`}
                </div>
                <ul className="list-disc space-y-0.5 pl-5 text-sm font-medium text-amber-900">
                  {sameDateMatches.map((entry) => {
                    const prop = entry.propertyId
                      ? propMap.get(entry.propertyId)
                      : undefined
                    const unit = entry.unitId
                      ? unitMap.get(entry.unitId)
                      : undefined
                    const entryLoc = entry.propertyId
                      ? `${prop?.name ?? "Property"} · ${
                          unit ? unit.unitLabel : "Whole Property"
                        }`
                      : APP_CONSTANTS.NON_PROPERTY_LABEL
                    const note = entry.notes?.trim()
                    return (
                      <li key={entry.id}>
                        <span className="font-mono font-bold">
                          {formatMoneyFromGbp(entry.amountMinorGbp)}
                        </span>
                        {" — "}
                        <span className="font-bold">{entryLoc}</span>
                        {" — "}
                        {entry.title}
                        {entry.holderOrVendor ? (
                          <span className="text-amber-800">
                            {" "}
                            (Paid to: {entry.holderOrVendor})
                          </span>
                        ) : null}
                        {note ? (
                          <span className="text-amber-800">
                            {" "}
                            · Note: {note}
                          </span>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-prop"
                icon={Building2}
                iconClassName="text-red-700"
              >
                Address (Property)
              </PmsFieldLabel>
              <AppSelect
                id="pms-exp-prop"
                value={selectedPropertyId}
                onValueChange={handlePropertyChange}
                required
                size="pms"
                placeholder="-- Choose Address --"
                leadingIcon={<Building2 className="size-4 text-red-700" />}
                wrapperClassName="mt-1.5"
                options={[
                  {
                    value: NON_PROPERTY_SENTINEL,
                    label: "Business / Non-Property (Misc / Shared)",
                    icon: <Briefcase className="size-4 text-blue-700" />,
                  },
                  ...properties.map((p) => ({
                    value: p.id,
                    label:
                      p.street && p.street !== p.name
                        ? `${p.name} — ${p.street}`
                        : p.name,
                    icon: <Building2 className="size-4 text-amber-600" />,
                  })),
                ]}
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-unit"
                icon={DoorOpen}
                iconClassName="text-red-700"
              >
                Flat
              </PmsFieldLabel>
              <AppSelect
                id="pms-exp-unit"
                value={unitChoice}
                onValueChange={setUnitChoice}
                required
                disabled={!selectedPropertyId}
                size="pms"
                placeholder="-- Choose Flat --"
                leadingIcon={<DoorOpen className="size-4 text-red-700" />}
                wrapperClassName="mt-1.5"
                options={
                  isNonProperty
                    ? [
                        {
                          value: MISC_FLAT_SENTINEL,
                          label: "Misc (Non-Property / Business-Wide)",
                          icon: <Tag className="size-4 text-blue-700" />,
                        },
                      ]
                    : [
                        {
                          value: WHOLE_PROPERTY_SENTINEL,
                          label: "Whole Property (All Flats)",
                          icon: <Building2 className="size-4 text-amber-600" />,
                        },
                        {
                          value: MISC_FLAT_SENTINEL,
                          label: "Misc (Not Flat-Specific)",
                          icon: <Tag className="size-4 text-slate-600" />,
                        },
                        ...propertyUnits.map((u) => ({
                          value: u.id,
                          label: u.unitLabel,
                          icon: <DoorOpen className="size-4 text-red-700" />,
                        })),
                      ]
                }
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-date"
                icon={Calendar}
                iconClassName="text-blue-700"
              >
                Date (DD/MM/YYYY)
              </PmsFieldLabel>
              <div className="mt-1.5">
                <PmsDateInput
                  id="pms-exp-date"
                  name="entryDate"
                  value={entryDate}
                  onChange={setEntryDate}
                  disableFuture
                  required
                />
              </div>
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-cat"
                icon={Tag}
                iconClassName="text-amber-700"
              >
                Category
              </PmsFieldLabel>
              <AppSelect
                id="pms-exp-cat"
                name="category"
                defaultValue={existingEntry?.category ?? "repairs"}
                size="pms"
                leadingIcon={<Tag className="size-4 text-amber-700" />}
                wrapperClassName="mt-1.5"
                options={EXPENSE_CATEGORIES.map((cat) => ({
                  value: cat.value,
                  label: cat.label,
                  icon: cat.icon,
                }))}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-vendor"
                icon={Store}
                iconClassName="text-slate-600"
              >
                Paid To / Supplier (Optional)
              </PmsFieldLabel>
              <AppSelect
                id="pms-exp-vendor"
                value={payeeChoice}
                onValueChange={(next) => {
                  setPayeeChoice(next)
                  if (next !== OTHER_PAYEE_SENTINEL) setCustomPayee("")
                }}
                size="pms"
                placeholder="-- Choose Paid To (Optional) --"
                leadingIcon={<Store className="size-4 text-slate-600" />}
                wrapperClassName="mt-1.5"
                options={[
                  {
                    value: "",
                    label: "None (Leave Blank)",
                    icon: <X className="size-4 text-slate-500" />,
                  },
                ]}
                groups={payeeGroups}
              />
              {payeeChoice === OTHER_PAYEE_SENTINEL ? (
                <input
                  id="pms-exp-vendor-custom"
                  type="text"
                  value={customPayee}
                  onChange={(e) => setCustomPayee(e.target.value)}
                  placeholder="Type person or company name"
                  maxLength={140}
                  className="mt-2 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
                />
              ) : null}
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-exp-notes"
                icon={FileText}
                iconClassName="text-slate-600"
              >
                Notes
              </PmsFieldLabel>
              <input
                id="pms-exp-notes"
                name="notes"
                type="text"
                maxLength={2000}
                defaultValue={existingEntry?.notes ?? ""}
                placeholder="Optional notes"
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base text-slate-900"
              />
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
