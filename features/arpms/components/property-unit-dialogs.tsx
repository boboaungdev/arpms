"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Building2,
  DoorOpen,
  Edit3,
  LogOut,
  Plus,
  UserPlus,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  createPropertyAction,
  createUnitAction,
  updatePropertyAction,
  updateUnitAction,
} from "@/features/arpms/actions/property.actions"
import {
  moveInTenancyAction,
  updateTenancyAction,
  vacateUnitAction,
} from "@/features/arpms/actions/tenancy.actions"
import {
  AppSelect,
  type AppSelectGroup,
} from "@/features/arpms/components/app-select"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  Property,
  RentalUnit,
  Tenancy,
} from "@/features/arpms/types/domain"
import { getReferenceTodayIso } from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

function PropertyFormDialog({
  property,
  trigger,
}: {
  property?: Property
  trigger: React.ReactElement
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const isEdit = Boolean(property)
  const formKey = `${open ? "open" : "closed"}-${property?.id ?? "new"}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? `Edit Property (${property?.name})`
              : "Add Rental Property"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update street address, postcode, or property label."
              : "Create a new street address to house flats or commercial shops."}
          </DialogDescription>
        </DialogHeader>
        <PropertyFormInner
          key={formKey}
          property={property}
          onDone={() => {
            setOpen(false)
            router.refresh()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function PropertyFormInner({
  property,
  onDone,
}: {
  property?: Property
  onDone: () => void
}) {
  const isEdit = Boolean(property)
  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = isEdit
        ? await updatePropertyAction(prev, fd)
        : await createPropertyAction(prev, fd)
      if (res.ok) onDone()
      return res
    },
    null
  )

  return (
    <form action={formAction}>
      <fieldset disabled={pending} className="space-y-3 disabled:opacity-65">
        {property ? (
          <input type="hidden" name="propertyId" value={property.id} />
        ) : null}

        <div className={isEdit ? "grid gap-3 sm:grid-cols-3" : undefined}>
          {property ? (
            <div className="space-y-1.5">
              <Label htmlFor="prop-code">Code</Label>
              <Input
                id="prop-code"
                name="code"
                defaultValue={property.code}
                maxLength={24}
                required
                className="font-mono"
              />
            </div>
          ) : null}
          <div className={isEdit ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
            <Label htmlFor="prop-name">Property Label</Label>
            <Input
              id="prop-name"
              name="name"
              defaultValue={property?.name ?? ""}
              maxLength={120}
              placeholder="e.g. 42 Victoria Ave"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="prop-street">Street Address</Label>
          <Input
            id="prop-street"
            name="street"
            defaultValue={property?.street ?? ""}
            maxLength={200}
            placeholder="e.g. 42 Victoria Avenue"
            required
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="prop-city">City</Label>
            <Input
              id="prop-city"
              name="city"
              defaultValue={property?.city ?? "Blackpool"}
              maxLength={80}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prop-post">Postcode</Label>
            <Input
              id="prop-post"
              name="postcode"
              defaultValue={property?.postcode ?? ""}
              maxLength={24}
              placeholder="e.g. FY1 2HL"
              required
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="prop-lender">Mortgage Lender</Label>
            <Input
              id="prop-lender"
              name="mortgageLender"
              defaultValue={property?.mortgageLender ?? ""}
              maxLength={120}
              placeholder="e.g. Barclays"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prop-mortgage-amt">Mortgage Amount (£)</Label>
            <Input
              id="prop-mortgage-amt"
              name="mortgageAmountMajor"
              type="number"
              step="0.01"
              min="0"
              defaultValue={
                property?.mortgageAmountMinorGbp
                  ? formatMajorInput(property.mortgageAmountMinorGbp)
                  : ""
              }
              placeholder="0.00"
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prop-mortgage-term">Term</Label>
            <Input
              id="prop-mortgage-term"
              name="mortgageTerm"
              defaultValue={property?.mortgageTerm ?? ""}
              maxLength={80}
              placeholder="e.g. 25 yrs"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="prop-notes">Notes</Label>
          <Textarea
            id="prop-notes"
            name="notes"
            rows={2}
            maxLength={2000}
            defaultValue={property?.notes ?? ""}
          />
        </div>

        {state?.message && !state.ok ? (
          <p className="text-xs text-destructive">{state.message}</p>
        ) : null}

        <DialogFooter>
          <Button type="submit" disabled={pending}>
            {isEdit ? (
              pending ? (
                "Saving..."
              ) : (
                "Save Property"
              )
            ) : (
              <>
                <Plus className="size-3.5" />
                {pending ? "Creating..." : "Create Property"}
              </>
            )}
          </Button>
        </DialogFooter>
      </fieldset>
    </form>
  )
}

export function AddPropertyDialog() {
  return (
    <PropertyFormDialog
      trigger={
        <Button size="sm" variant="outline">
          <Building2 className="size-3.5" />
          Add Property
        </Button>
      }
    />
  )
}

export function EditPropertyDialog({
  property,
  trigger,
}: {
  property: Property
  trigger?: React.ReactElement
}) {
  return (
    <PropertyFormDialog
      property={property}
      trigger={
        trigger ?? (
          <Button size="xs" variant="outline">
            <Edit3 className="size-3" />
            Edit
          </Button>
        )
      }
    />
  )
}

function UnitFormDialog({
  properties,
  unit,
  trigger,
}: {
  properties: Property[]
  unit?: RentalUnit
  trigger: React.ReactElement
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const isEdit = Boolean(unit)
  const formKey = `${open ? "open" : "closed"}-${unit?.id ?? "new"}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? `Edit Unit (${unit?.displayName})`
              : "Add Rental Flat or Shop"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Modify unit label, type, floor, Monthly Rent (PCM), or notes."
              : "Add a new lettable unit under an existing property."}
          </DialogDescription>
        </DialogHeader>
        <UnitFormInner
          key={formKey}
          properties={properties}
          unit={unit}
          onDone={() => {
            setOpen(false)
            router.refresh()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function UnitFormInner({
  properties,
  unit,
  onDone,
}: {
  properties: Property[]
  unit?: RentalUnit
  onDone: () => void
}) {
  const isEdit = Boolean(unit)
  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = isEdit
        ? await updateUnitAction(prev, fd)
        : await createUnitAction(prev, fd)
      if (res.ok) onDone()
      return res
    },
    null
  )

  return (
    <form action={formAction}>
      <fieldset disabled={pending} className="space-y-3 disabled:opacity-65">
        {unit ? <input type="hidden" name="unitId" value={unit.id} /> : null}

        <div className="space-y-1.5">
          <Label htmlFor="unit-prop">Property</Label>
          <AppSelect
            id="unit-prop"
            name="propertyId"
            defaultValue={unit?.propertyId ?? properties[0]?.id}
            placeholder="Add a property first"
            options={properties.map((p) => ({
              value: p.id,
              label: `${p.name} (${p.city})`,
            }))}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="unit-label">Unit Label</Label>
            <Input
              id="unit-label"
              name="unitLabel"
              defaultValue={unit?.unitLabel ?? ""}
              maxLength={120}
              placeholder="e.g. Flat 6 or Shop"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="unit-type">Unit Type</Label>
            <AppSelect
              id="unit-type"
              name="unitType"
              defaultValue={unit?.unitType ?? "flat"}
              options={[
                { value: "flat", label: "Residential Flat" },
                { value: "shop", label: "Commercial Shop" },
              ]}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="unit-floor">Floor</Label>
            <Input
              id="unit-floor"
              name="floor"
              defaultValue={unit?.floor ?? "Ground Floor"}
              maxLength={80}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="unit-rent">Monthly Rent (PCM £)</Label>
            <Input
              id="unit-rent"
              name="monthlyRentMajor"
              type="number"
              step="0.01"
              min="0.01"
              defaultValue={
                unit
                  ? formatMajorInput(
                      Math.round((unit.weeklyRentMinorGbp * 52) / 12)
                    )
                  : "450.00"
              }
              required
              className="font-mono"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="unit-notes">Notes</Label>
          <Input
            id="unit-notes"
            name="notes"
            defaultValue={unit?.notes ?? ""}
            maxLength={2000}
            placeholder="Optional notes"
          />
        </div>

        {state?.message && !state.ok ? (
          <p className="text-xs text-destructive">{state.message}</p>
        ) : null}

        <DialogFooter>
          <Button type="submit" disabled={pending}>
            {isEdit ? (
              pending ? (
                "Saving..."
              ) : (
                "Save Unit"
              )
            ) : (
              <>
                <Plus className="size-3.5" />
                {pending ? "Adding..." : "Create Unit"}
              </>
            )}
          </Button>
        </DialogFooter>
      </fieldset>
    </form>
  )
}

export function AddUnitDialog({ properties }: { properties: Property[] }) {
  return (
    <UnitFormDialog
      properties={properties}
      trigger={
        <Button size="sm" variant="outline">
          <DoorOpen className="size-3.5" />
          Add Unit
        </Button>
      }
    />
  )
}

export function EditUnitDialog({
  properties,
  unit,
  trigger,
}: {
  properties: Property[]
  unit: RentalUnit
  trigger?: React.ReactElement
}) {
  return (
    <UnitFormDialog
      properties={properties}
      unit={unit}
      trigger={
        trigger ?? (
          <Button
            size="xs"
            variant="outline"
            aria-label={`Edit ${unit.displayName}`}
          >
            <Edit3 className="size-3" />
          </Button>
        )
      }
    />
  )
}

function buildUnitGroupsForMoveIn(
  units: RentalUnit[],
  properties?: Property[]
): AppSelectGroup[] {
  const propMap = new Map((properties ?? []).map((p) => [p.id, p.name]))
  const grouped = new Map<string, { label: string; units: RentalUnit[] }>()

  if (properties && properties.length > 0) {
    for (const p of properties) {
      grouped.set(p.id, { label: p.name, units: [] })
    }
  }

  for (const u of units) {
    const existing = grouped.get(u.propertyId)
    if (existing) {
      existing.units.push(u)
    } else {
      const fallbackLabel =
        propMap.get(u.propertyId) ??
        u.displayName.split(",")[0]?.trim() ??
        u.propertyId
      grouped.set(u.propertyId, { label: fallbackLabel, units: [u] })
    }
  }

  return Array.from(grouped.values())
    .filter((g) => g.units.length > 0)
    .map((g) => ({
      label: `${g.label} (${g.units.length})`,
      options: g.units.map((u) => {
        const pcmText = `£${((u.weeklyRentMinorGbp * 52) / 1200).toFixed(2)}/mo (PCM)`
        return {
          value: u.id,
          label: `${u.unitLabel} · ${pcmText}`,
          selectedLabel: `${u.displayName} (${pcmText})`,
        }
      }),
    }))
}

export function MoveInTenantDialog({
  properties,
  units,
  defaultUnitId,
  trigger,
}: {
  properties?: Property[]
  units: RentalUnit[]
  defaultUnitId?: string
  trigger?: React.ReactElement
}) {
  const [open, setOpen] = React.useState(false)
  const formKey = `${open ? "open" : "closed"}-${defaultUnitId ?? ""}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger render={trigger} />
      ) : (
        <DialogTrigger
          render={
            <Button size="sm">
              <UserPlus className="size-3.5" />
              Move In Tenant
            </Button>
          }
        />
      )}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Move In New Tenant / Lease Turnover</DialogTitle>
          <DialogDescription>
            Creates a new tenancy record without wiping historical overdue rent
            (arrears) or previous vacancy loss (void) balances on the unit.
          </DialogDescription>
        </DialogHeader>
        <MoveInForm
          key={formKey}
          properties={properties}
          units={units}
          defaultUnitId={defaultUnitId}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function MoveInForm({
  properties,
  units,
  defaultUnitId,
  onDone,
}: {
  properties?: Property[]
  units: RentalUnit[]
  defaultUnitId?: string
  onDone: () => void
}) {
  const router = useRouter()
  const initialUnit = units.find((u) => u.id === defaultUnitId) ?? units[0]
  const [selectedUnitId, setSelectedUnitId] = React.useState(
    initialUnit?.id ?? ""
  )
  const [monthlyMajor, setMonthlyMajor] = React.useState(
    initialUnit
      ? formatMajorInput(Math.round((initialUnit.weeklyRentMinorGbp * 52) / 12))
      : "450.00"
  )

  function handleUnitChange(unitId: string) {
    setSelectedUnitId(unitId)
    const found = units.find((u) => u.id === unitId)
    if (found) {
      setMonthlyMajor(
        formatMajorInput(Math.round((found.weeklyRentMinorGbp * 52) / 12))
      )
    }
  }

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await moveInTenancyAction(prev, fd)
      if (res.ok) {
        onDone()
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <form action={formAction}>
      <fieldset disabled={pending} className="space-y-3 disabled:opacity-65">
        <div className="space-y-1.5">
          <Label htmlFor="mi-unit">Unit</Label>
          <AppSelect
            id="mi-unit"
            name="unitId"
            value={selectedUnitId}
            placeholder="No rental units available"
            onValueChange={handleUnitChange}
            groups={buildUnitGroupsForMoveIn(units, properties)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mi-names">Tenant Name(s)</Label>
          <Input
            id="mi-names"
            name="tenantNamesRaw"
            maxLength={200}
            placeholder="e.g. Sarah Jenkins & Tom Hale"
            required
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="mi-start">Move-In Date</Label>
            <Input
              id="mi-start"
              name="startDate"
              type="date"
              defaultValue={getReferenceTodayIso()}
              required
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mi-rent">Monthly Rent (PCM £)</Label>
            <Input
              id="mi-rent"
              name="monthlyRentMajor"
              type="number"
              step="0.01"
              min="0.01"
              value={monthlyMajor}
              onChange={(e) => setMonthlyMajor(e.target.value)}
              required
              className="font-mono"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="mi-cadence">Billing Frequency</Label>
            <AppSelect
              id="mi-cadence"
              name="billingCadence"
              defaultValue="pcm"
              options={[
                { value: "pcm", label: "Calendar Monthly (PCM)" },
                { value: "four_weekly", label: "4-Weekly" },
                { value: "weekly", label: "Weekly" },
              ]}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mi-source">Payment Source</Label>
            <AppSelect
              id="mi-source"
              name="paymentSource"
              defaultValue="tenant"
              options={[
                { value: "tenant", label: "Tenant Direct" },
                {
                  value: "housing_benefit",
                  label: "Housing Benefit / Universal Credit (UC)",
                },
                { value: "mixed", label: "Mixed (Benefit + Top-up)" },
              ]}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="mi-open">Opening Balance</Label>
            <Input
              id="mi-open"
              name="openingBalanceMajor"
              type="number"
              step="0.01"
              defaultValue="0.00"
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mi-dep">Deposit / Bond</Label>
            <Input
              id="mi-dep"
              name="depositMajor"
              type="number"
              step="0.01"
              defaultValue="300.00"
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mi-holder">Deposit Holder</Label>
            <Input
              id="mi-holder"
              name="depositHolder"
              maxLength={140}
              defaultValue="DPS / Scheme"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mi-notes">Tenancy Notes</Label>
          <Textarea id="mi-notes" name="notes" rows={2} maxLength={2000} />
        </div>
        {state?.message && !state.ok ? (
          <p className="text-xs text-destructive">{state.message}</p>
        ) : null}
        <DialogFooter>
          <Button type="submit" disabled={pending}>
            {pending ? "Moving In..." : "Start Tenancy"}
          </Button>
        </DialogFooter>
      </fieldset>
    </form>
  )
}

export function EditTenancyDialog({
  tenancy,
  trigger,
}: {
  tenancy: Tenancy
  trigger?: React.ReactElement
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const formKey = `${open ? "open" : "closed"}-${tenancy.id}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger render={trigger} />
      ) : (
        <DialogTrigger
          render={
            <Button size="xs" variant="outline">
              <Edit3 className="size-3" />
              Edit
            </Button>
          }
        />
      )}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Update Tenancy ({tenancy.displayName})</DialogTitle>
          <DialogDescription>
            Edit tenant name(s), status, dates, billing cadence, rent, or bond
            without resetting ledger history.
          </DialogDescription>
        </DialogHeader>
        <EditTenancyFormInner
          key={formKey}
          tenancy={tenancy}
          onDone={() => {
            setOpen(false)
            router.refresh()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function EditTenancyFormInner({
  tenancy,
  onDone,
}: {
  tenancy: Tenancy
  onDone: () => void
}) {
  const [vacating, startVacate] = React.useTransition()
  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await updateTenancyAction(prev, fd)
      if (res.ok) onDone()
      return res
    },
    null
  )

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="tenancyId" value={tenancy.id} />
      <div className="space-y-1.5">
        <Label htmlFor="et-names">Tenant Name(s) (separate with &amp;)</Label>
        <Input
          id="et-names"
          name="tenantNamesRaw"
          maxLength={200}
          defaultValue={tenancy.displayName}
          required
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="et-status">Status</Label>
          <AppSelect
            id="et-status"
            name="status"
            defaultValue={tenancy.status}
            options={[
              { value: "active", label: "Active" },
              { value: "notice_given", label: "Notice Given" },
              { value: "ended", label: "Ended (Vacated)" },
            ]}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="et-start">Move-In Date</Label>
          <Input
            id="et-start"
            name="startDate"
            type="date"
            defaultValue={tenancy.startDate}
            required
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="et-notice">Notice / Leave Date</Label>
          <Input
            id="et-notice"
            name="noticeLeaveDate"
            type="date"
            defaultValue={tenancy.noticeLeaveDate ?? ""}
            className="font-mono"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="et-cadence">Billing Frequency</Label>
          <AppSelect
            id="et-cadence"
            name="billingCadence"
            defaultValue={tenancy.billingCadence}
            options={[
              { value: "pcm", label: "Calendar Monthly (PCM)" },
              { value: "four_weekly", label: "4-Weekly" },
              { value: "weekly", label: "Weekly" },
            ]}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="et-source">Payment Source</Label>
          <AppSelect
            id="et-source"
            name="paymentSource"
            defaultValue={tenancy.paymentSource}
            options={[
              { value: "tenant", label: "Tenant Direct" },
              {
                value: "housing_benefit",
                label: "Housing Benefit / Universal Credit (UC)",
              },
              { value: "mixed", label: "Mixed (Benefit + Top-up)" },
            ]}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="et-rent">Monthly Rent (PCM £)</Label>
          <Input
            id="et-rent"
            name="monthlyRentMajor"
            type="number"
            step="0.01"
            min="0.01"
            defaultValue={formatMajorInput(
              tenancy.agreedPcmMinorGbp ??
                Math.round((tenancy.weeklyRentMinorGbp * 52) / 12)
            )}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="et-dep">Bond / Deposit (£)</Label>
          <Input
            id="et-dep"
            name="depositMajor"
            type="number"
            step="0.01"
            defaultValue={formatMajorInput(tenancy.depositMinorGbp)}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="et-holder">Holder</Label>
          <Input
            id="et-holder"
            name="depositHolder"
            defaultValue={tenancy.depositHolder}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="et-notes">Notes</Label>
        <Textarea
          id="et-notes"
          name="notes"
          rows={2}
          defaultValue={tenancy.notes}
        />
      </div>

      {state?.message && !state.ok ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}

      <DialogFooter className="flex flex-wrap items-center justify-between gap-2">
        {tenancy.status !== "ended" ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={vacating}
            onClick={() => {
              startVacate(async () => {
                await vacateUnitAction(
                  tenancy.id,
                  tenancy.noticeLeaveDate || getReferenceTodayIso()
                )
                onDone()
              })
            }}
          >
            <LogOut className="size-3.5" />
            Mark Vacated
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save Changes"}
        </Button>
      </DialogFooter>
    </form>
  )
}
