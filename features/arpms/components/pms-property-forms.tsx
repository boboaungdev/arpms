"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, X } from "lucide-react"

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
import { APP_CONSTANTS } from "@/constants/app"
import { useActionToast } from "@/features/arpms/components/action-toast"
import { GroupedUnitOptions } from "@/features/arpms/components/grouped-unit-options"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  Property,
  RentalUnit,
  Tenancy,
} from "@/features/arpms/types/domain"
import { getReferenceTodayIso } from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

export function PmsPropertyForm({
  property,
}: {
  property?: Property
}) {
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
        <h2 className="text-xl font-bold text-slate-900">
          {isEdit ? `EDIT PROPERTY: ${property?.name}` : "+ ADD PROPERTY"}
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
              <label
                htmlFor="pms-prop-name"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Property Name
              </label>
              <input
                id="pms-prop-name"
                name="name"
                defaultValue={property?.name ?? ""}
                maxLength={120}
                placeholder="e.g. 5 Byron Rd"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="pms-prop-street"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Street Address
              </label>
              <input
                id="pms-prop-street"
                name="street"
                defaultValue={property?.street ?? ""}
                maxLength={200}
                placeholder="e.g. 5 Byron Road"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base text-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pms-prop-city"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                City
              </label>
              <input
                id="pms-prop-city"
                name="city"
                defaultValue={property?.city ?? "Blackpool"}
                maxLength={80}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="pms-prop-post"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Postcode
              </label>
              <input
                id="pms-prop-post"
                name="postcode"
                defaultValue={property?.postcode ?? ""}
                maxLength={24}
                placeholder="e.g. M1 4BY"
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pms-prop-notes"
              className="block text-sm font-bold uppercase text-slate-700"
            >
              Notes
            </label>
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

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-13 flex-1 items-center justify-center gap-2 bg-amber-600 px-6 text-lg font-bold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              <Check className="size-5" />
              {pending ? "SAVING..." : "SAVE PROPERTY"}
            </button>
            <Link
              href="/properties"
              className="inline-flex h-13 items-center justify-center bg-slate-200 px-6 text-lg font-bold text-slate-900 hover:bg-slate-300"
            >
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
        <h2 className="text-xl font-bold text-slate-900">
          {isEdit ? `EDIT FLAT: ${unit?.displayName}` : "+ ADD FLAT"}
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
          <input type="hidden" name="unitType" value={unit?.unitType ?? "flat"} />
          <input
            type="hidden"
            name="floor"
            value={unit?.floor ?? "Ground Floor"}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="pms-flat-prop"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Property
              </label>
              <select
                id="pms-flat-prop"
                name="propertyId"
                defaultValue={unit?.propertyId ?? properties[0]?.id}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pms-flat-label"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Flat Name
              </label>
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
              <label
                htmlFor="pms-flat-rent"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Monthly Rent (£)
              </label>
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
                    : "400.00"
                }
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pms-flat-notes"
              className="block text-sm font-bold uppercase text-slate-700"
            >
              Notes
            </label>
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

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-13 flex-1 items-center justify-center gap-2 bg-blue-700 px-6 text-lg font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <Check className="size-5" />
              {pending ? "SAVING..." : "SAVE FLAT"}
            </button>
            <Link
              href="/properties"
              className="inline-flex h-13 items-center justify-center bg-slate-200 px-6 text-lg font-bold text-slate-900 hover:bg-slate-300"
            >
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
    : units[0]
      ? formatMajorInput(Math.round((units[0].weeklyRentMinorGbp * 52) / 12))
      : "400.00"

  return (
    <div className="border-4 border-emerald-700 bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">
          {isEdit ? `EDIT TENANT: ${tenancy?.displayName}` : "+ ADD TENANT"}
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
              tenancy
                ? "sm:grid-cols-3"
                : "sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {!tenancy ? (
              <div>
                <label
                  htmlFor="pms-ten-unit"
                  className="block text-sm font-bold uppercase text-slate-700"
                >
                  Flat
                </label>
                <select
                  id="pms-ten-unit"
                  name="unitId"
                  defaultValue={units[0]?.id}
                  required
                  className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
                >
                  <GroupedUnitOptions properties={properties} units={units} />
                </select>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="pms-ten-name"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Tenant Name
              </label>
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
              <label
                htmlFor="pms-ten-rent"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Monthly Rent ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </label>
              <input
                id="pms-ten-rent"
                name="monthlyRentMajor"
                type="number"
                step="0.01"
                min="0.01"
                defaultValue={defaultRentMajor}
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="pms-ten-deposit"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Deposit ({APP_CONSTANTS.CURRENCY_SYMBOL})
              </label>
              <input
                id="pms-ten-deposit"
                name="depositMajor"
                type="number"
                step="0.01"
                min="0"
                defaultValue={
                  tenancy ? formatMajorInput(tenancy.depositMinorGbp) : "0.00"
                }
                required
                className="mt-1.5 h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-lg font-bold text-blue-700"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pms-ten-notes"
              className="block text-sm font-bold uppercase text-slate-700"
            >
              Notes
            </label>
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
