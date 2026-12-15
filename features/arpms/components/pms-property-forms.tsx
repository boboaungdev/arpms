"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Banknote,
  Building2,
  Check,
  DoorOpen,
  FileText,
  Hash,
  MapPin,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import {
  createPropertyAction,
  createUnitAction,
  updatePropertyAction,
  updateUnitAction,
} from "@/features/arpms/actions/property.actions"
import {
  moveInTenancyAction,
  updateTenancyAction,
} from "@/features/arpms/actions/tenancy.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import { GroupedUnitOptions } from "@/features/arpms/components/grouped-unit-options"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  Property,
  RentalUnit,
  Tenancy,
} from "@/features/arpms/types/domain"
import { getReferenceTodayIso } from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

export function PmsPropertyForm({ property }: { property?: Property }) {
  const router = useRouter()
  const { showToast } = useActionToast()
  const isEdit = Boolean(property)

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = isEdit
        ? await updatePropertyAction(prev, fd)
        : await createPropertyAction(prev, fd)
      if (res.ok) {
        showToast({ message: res.message })
        router.push("/properties")
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <div className="border-4 border-amber-600 bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 pb-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Building2 className="size-6 text-amber-600" />
          <span>
            {isEdit ? `EDIT PROPERTY: ${property?.name}` : "+ ADD PROPERTY"}
          </span>
        </h2>
        <Link
          href="/properties"
          className="inline-flex h-10 items-center gap-1.5 bg-slate-200 px-4 text-sm font-bold text-slate-900 hover:bg-slate-300"
        >
          <X className="size-4" />
          CANCEL
        </Link>
      </div>

      <form action={formAction}>
        <fieldset disabled={pending} className="space-y-4 disabled:opacity-65">
          {property ? (
            <>
              <input type="hidden" name="propertyId" value={property.id} />
              <input type="hidden" name="code" value={property.code} />
            </>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-prop-name"
                icon={Building2}
                iconClassName="text-amber-600"
              >
                Property Name
              </PmsFieldLabel>
              <input
                id="pms-prop-name"
                name="name"
                defaultValue={property?.name ?? ""}
                minLength={2}
                maxLength={120}
                placeholder="e.g. 5 Byron Rd"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-prop-street"
                icon={MapPin}
                iconClassName="text-amber-600"
              >
                Street Address
              </PmsFieldLabel>
              <input
                id="pms-prop-street"
                name="street"
                defaultValue={property?.street ?? ""}
                minLength={2}
                maxLength={200}
                placeholder="e.g. 5 Byron Road"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base text-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PmsFieldLabel
                htmlFor="pms-prop-city"
                icon={MapPin}
                iconClassName="text-slate-600"
              >
                City
              </PmsFieldLabel>
              <input
                id="pms-prop-city"
                name="city"
                defaultValue={property?.city ?? "Blackpool"}
                minLength={2}
                maxLength={80}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-prop-post"
                icon={Hash}
                iconClassName="text-slate-600"
              >
                Postcode
              </PmsFieldLabel>
              <input
                id="pms-prop-post"
                name="postcode"
                defaultValue={property?.postcode ?? ""}
                minLength={2}
                maxLength={24}
                placeholder="e.g. M1 4BY"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base text-slate-900"
              />
            </div>
          </div>

          <div>
            <PmsFieldLabel
              htmlFor="pms-prop-notes"
              icon={FileText}
              iconClassName="text-slate-600"
            >
              Notes
            </PmsFieldLabel>
            <input
              id="pms-prop-notes"
              name="notes"
              defaultValue={property?.notes ?? ""}
              maxLength={2000}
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
              disabled={pending}
              className="inline-flex h-13 w-full items-center justify-center gap-2 bg-amber-600 px-6 text-lg font-bold text-white hover:bg-amber-700 disabled:opacity-60 sm:flex-1"
            >
              <Check className="size-5" />
              {pending ? "SAVING..." : "SAVE PROPERTY"}
            </button>
            <Link
              href="/properties"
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

export function PmsFlatForm({
  properties,
  unit,
}: {
  properties: Property[]
  unit?: RentalUnit
}) {
  const router = useRouter()
  const { showToast } = useActionToast()
  const isEdit = Boolean(unit)

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = isEdit
        ? await updateUnitAction(prev, fd)
        : await createUnitAction(prev, fd)
      if (res.ok) {
        showToast({ message: res.message })
        router.push("/properties")
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <div className="border-4 border-blue-700 bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 pb-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <DoorOpen className="size-6 text-blue-700" />
          <span>
            {isEdit ? `EDIT FLAT: ${unit?.displayName}` : "+ ADD FLAT"}
          </span>
        </h2>
        <Link
          href="/properties"
          className="inline-flex h-10 items-center gap-1.5 bg-slate-200 px-4 text-sm font-bold text-slate-900 hover:bg-slate-300"
        >
          <X className="size-4" />
          CANCEL
        </Link>
      </div>

      <form action={formAction}>
        <fieldset disabled={pending} className="space-y-4 disabled:opacity-65">
          {unit ? <input type="hidden" name="unitId" value={unit.id} /> : null}
          <input
            type="hidden"
            name="unitType"
            value={unit?.unitType ?? "flat"}
          />
          <input
            type="hidden"
            name="floor"
            value={unit?.floor ?? "Ground Floor"}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <PmsFieldLabel
                htmlFor="pms-flat-prop"
                icon={Building2}
                iconClassName="text-blue-700"
              >
                Property
              </PmsFieldLabel>
              <select
                id="pms-flat-prop"
                name="propertyId"
                defaultValue={unit?.propertyId ?? ""}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              >
                <option value="" disabled>
                  -- Choose Property --
                </option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-flat-label"
                icon={DoorOpen}
                iconClassName="text-blue-700"
              >
                Flat Name
              </PmsFieldLabel>
              <input
                id="pms-flat-label"
                name="unitLabel"
                defaultValue={unit?.unitLabel ?? ""}
                maxLength={120}
                placeholder="e.g. Flat 3"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-flat-rent"
                icon={Banknote}
                iconClassName="text-emerald-700"
              >
                Monthly Rent ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </PmsFieldLabel>
              <input
                id="pms-flat-rent"
                name="monthlyRentMajor"
                type="number"
                step="0.01"
                min="0.01"
                defaultValue={
                  unit
                    ? formatMajorInput(
                        Math.round((unit.weeklyRentMinorGbp * 52) / 12)
                      )
                    : ""
                }
                placeholder="0.00"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-slate-900"
              />
            </div>
          </div>

          <div>
            <PmsFieldLabel
              htmlFor="pms-flat-notes"
              icon={FileText}
              iconClassName="text-slate-600"
            >
              Notes
            </PmsFieldLabel>
            <input
              id="pms-flat-notes"
              name="notes"
              defaultValue={unit?.notes ?? ""}
              maxLength={2000}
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
              disabled={pending}
              className="inline-flex h-13 w-full items-center justify-center gap-2 bg-blue-700 px-6 text-lg font-bold text-white hover:bg-blue-800 disabled:opacity-60 sm:flex-1"
            >
              <Check className="size-5" />
              {pending ? "SAVING..." : "SAVE FLAT"}
            </button>
            <Link
              href="/properties"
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

export function PmsTenantForm({
  properties,
  units,
  tenancy,
}: {
  properties: Property[]
  units: RentalUnit[]
  tenancy?: Tenancy
}) {
  const router = useRouter()
  const { showToast } = useActionToast()
  const isEdit = Boolean(tenancy)

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = isEdit
        ? await updateTenancyAction(prev, fd)
        : await moveInTenancyAction(prev, fd)
      if (res.ok) {
        showToast({ message: res.message })
        router.push("/properties")
        router.refresh()
      }
      return res
    },
    null
  )

  const defaultRentMajor = tenancy
    ? formatMajorInput(
        tenancy.agreedPcmMinorGbp ??
          Math.round((tenancy.weeklyRentMinorGbp * 52) / 12)
      )
    : ""

  return (
    <div className="border-4 border-emerald-700 bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 pb-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <UserPlus className="size-6 text-emerald-700" />
          <span>
            {isEdit ? `EDIT TENANT: ${tenancy?.displayName}` : "+ ADD TENANT"}
          </span>
        </h2>
        <Link
          href="/properties"
          className="inline-flex h-10 items-center gap-1.5 bg-slate-200 px-4 text-sm font-bold text-slate-900 hover:bg-slate-300"
        >
          <X className="size-4" />
          CANCEL
        </Link>
      </div>

      <form action={formAction}>
        <fieldset disabled={pending} className="space-y-4 disabled:opacity-65">
          {tenancy ? (
            <>
              <input type="hidden" name="tenancyId" value={tenancy.id} />
              <input type="hidden" name="status" value={tenancy.status} />
            </>
          ) : (
            <>
              <input
                type="hidden"
                name="startDate"
                value={getReferenceTodayIso()}
              />
              <input type="hidden" name="billingCadence" value="pcm" />
              <input type="hidden" name="paymentSource" value="tenant" />
              <input type="hidden" name="openingBalanceMajor" value="0" />
            </>
          )}

          <div
            className={`grid gap-4 ${
              tenancy ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {!tenancy ? (
              <div>
                <PmsFieldLabel
                  htmlFor="pms-ten-unit"
                  icon={DoorOpen}
                  iconClassName="text-emerald-700"
                >
                  Flat
                </PmsFieldLabel>
                <select
                  id="pms-ten-unit"
                  name="unitId"
                  defaultValue=""
                  required
                  className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
                >
                  <option value="" disabled>
                    -- Choose Flat --
                  </option>
                  <GroupedUnitOptions properties={properties} units={units} />
                </select>
              </div>
            ) : null}

            <div>
              <PmsFieldLabel
                htmlFor="pms-ten-name"
                icon={User}
                iconClassName="text-emerald-700"
              >
                Tenant Name
              </PmsFieldLabel>
              <input
                id="pms-ten-name"
                name="tenantNamesRaw"
                defaultValue={tenancy?.displayName ?? ""}
                minLength={2}
                maxLength={200}
                placeholder="e.g. J & R Stilles"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-ten-rent"
                icon={Banknote}
                iconClassName="text-emerald-700"
              >
                Monthly Rent ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </PmsFieldLabel>
              <input
                id="pms-ten-rent"
                name="monthlyRentMajor"
                type="number"
                step="0.01"
                min="0.01"
                defaultValue={defaultRentMajor}
                placeholder="0.00"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <PmsFieldLabel
                htmlFor="pms-ten-deposit"
                icon={ShieldCheck}
                iconClassName="text-blue-700"
              >
                Deposit ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </PmsFieldLabel>
              <input
                id="pms-ten-deposit"
                name="depositMajor"
                type="number"
                step="0.01"
                min="0"
                defaultValue={
                  tenancy ? formatMajorInput(tenancy.depositMinorGbp) : ""
                }
                placeholder="0.00"
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-blue-700"
              />
            </div>
          </div>

          <div>
            <PmsFieldLabel
              htmlFor="pms-ten-notes"
              icon={FileText}
              iconClassName="text-slate-600"
            >
              Notes
            </PmsFieldLabel>
            <input
              id="pms-ten-notes"
              name="notes"
              defaultValue={tenancy?.notes ?? ""}
              maxLength={2000}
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
              disabled={pending}
              className="inline-flex h-13 w-full items-center justify-center gap-2 bg-emerald-700 px-6 text-lg font-bold text-white hover:bg-emerald-800 disabled:opacity-60 sm:flex-1"
            >
              <Check className="size-5" />
              {pending ? "SAVING..." : "SAVE TENANT"}
            </button>
            <Link
              href="/properties"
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
