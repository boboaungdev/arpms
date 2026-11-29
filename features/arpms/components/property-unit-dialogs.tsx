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
} from "@/features/arpms/actions/property.actions"
import {
  moveInTenancyAction,
  updateTenancyAction,
  vacateUnitAction,
} from "@/features/arpms/actions/tenancy.actions"
import type { ActionResult } from "@/features/arpms/types"
import { CURRENCY_META, formatMajorInput } from "@/lib/format/money"
import type {
  CurrencyCode,
  FxRates,
  Property,
  RentalUnit,
  Tenancy,
} from "@/lib/mock-db/types"

export function AddPropertyDialog() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await createPropertyAction(prev, fd)
      if (res.ok) {
        setOpen(false)
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant="outline">
            <Building2 className="size-3.5" />
            Add Property
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Rental Property</DialogTitle>
          <DialogDescription>
            Create a new street address to house flats or commercial shops.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="prop-name">Property Label</Label>
            <Input
              id="prop-name"
              name="name"
              placeholder="e.g. 42 Victoria Ave"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prop-street">Street Address</Label>
            <Input
              id="prop-street"
              name="street"
              placeholder="e.g. 42 Victoria Avenue"
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prop-city">City</Label>
              <Input id="prop-city" name="city" defaultValue="Manchester" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prop-post">Postcode</Label>
              <Input id="prop-post" name="postcode" defaultValue="M1 2AB" required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prop-notes">Notes</Label>
            <Input id="prop-notes" name="notes" placeholder="Optional property notes" />
          </div>
          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Saving..." : "Create Property"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AddUnitDialog({
  properties,
  activeCurrency,
}: {
  properties: Property[]
  activeCurrency: CurrencyCode
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await createUnitAction(prev, fd)
      if (res.ok) {
        setOpen(false)
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant="outline">
            <DoorOpen className="size-3.5" />
            Add Unit
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Rental Flat or Shop</DialogTitle>
          <DialogDescription>
            Add a new lettable unit under an existing property.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="unit-prop">Property</Label>
            <select
              id="unit-prop"
              name="propertyId"
              defaultValue={properties[0]?.id}
              className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.city})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="unit-label">Unit Label</Label>
              <Input
                id="unit-label"
                name="unitLabel"
                placeholder="e.g. Flat 6 or Shop"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="unit-type">Unit Type</Label>
              <select
                id="unit-type"
                name="unitType"
                defaultValue="flat"
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                <option value="flat">Residential Flat</option>
                <option value="shop">Commercial Shop</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="unit-floor">Floor</Label>
              <Input id="unit-floor" name="floor" defaultValue="1st Floor" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="unit-rent">
                Weekly Rent ({CURRENCY_META[activeCurrency].symbol})
              </Label>
              <Input
                id="unit-rent"
                name="weeklyRentMajor"
                type="number"
                step="0.01"
                defaultValue="85.00"
                required
                className="font-mono"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="unit-notes">Notes</Label>
            <Input id="unit-notes" name="notes" placeholder="Optional notes" />
          </div>
          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Adding..." : "Create Unit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function MoveInTenantDialog({
  units,
  defaultUnitId,
  activeCurrency,
  fxRates,
  trigger,
}: {
  units: RentalUnit[]
  defaultUnitId?: string
  activeCurrency: CurrencyCode
  fxRates: FxRates
  trigger?: React.ReactElement
}) {
  const [open, setOpen] = React.useState(false)
  const formKey = `${open ? "open" : "closed"}-${defaultUnitId ?? ""}-${activeCurrency}`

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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Move In New Tenancy</DialogTitle>
          <DialogDescription>
            Creates a clean tenancy ledger starting at its opening balance without
            inheriting previous tenants&apos; arrears or void periods.
          </DialogDescription>
        </DialogHeader>
        <MoveInTenantForm
          key={formKey}
          units={units}
          defaultUnitId={defaultUnitId}
          activeCurrency={activeCurrency}
          fxRates={fxRates}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function MoveInTenantForm({
  units,
  defaultUnitId,
  activeCurrency,
  fxRates,
  onDone,
}: {
  units: RentalUnit[]
  defaultUnitId?: string
  activeCurrency: CurrencyCode
  fxRates: FxRates
  onDone: () => void
}) {
  const router = useRouter()
  const initialUnitId = defaultUnitId ?? units[0]?.id ?? ""
  const initialUnit = units.find((u) => u.id === initialUnitId) ?? units[0]

  const [selectedUnitId, setSelectedUnitId] = React.useState(initialUnitId)
  const [weeklyMajor, setWeeklyMajor] = React.useState(() =>
    formatMajorInput(
      initialUnit?.weeklyRentMinorGbp ?? 8500,
      activeCurrency,
      fxRates
    )
  )

  function handleUnitChange(nextId: string) {
    setSelectedUnitId(nextId)
    const nextUnit = units.find((u) => u.id === nextId)
    if (nextUnit) {
      setWeeklyMajor(
        formatMajorInput(nextUnit.weeklyRentMinorGbp, activeCurrency, fxRates)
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
    <form action={formAction} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="mi-unit">Unit</Label>
        <select
          id="mi-unit"
          name="unitId"
          value={selectedUnitId}
          onChange={(e) => handleUnitChange(e.target.value)}
          className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.displayName} (£{(u.weeklyRentMinorGbp / 100).toFixed(2)}/wk)
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="mi-names">Tenant Name(s)</Label>
        <Input
          id="mi-names"
          name="tenantNamesRaw"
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
            defaultValue="2021-02-18"
            required
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mi-rent">
            Weekly Rent ({CURRENCY_META[activeCurrency].symbol})
          </Label>
          <Input
            id="mi-rent"
            name="weeklyRentMajor"
            type="number"
            step="0.01"
            value={weeklyMajor}
            onChange={(e) => setWeeklyMajor(e.target.value)}
            required
            className="font-mono"
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="mi-cadence">Payment Cadence</Label>
          <select
            id="mi-cadence"
            name="billingCadence"
            defaultValue="pcm"
            className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
          >
            <option value="weekly">Weekly</option>
            <option value="four_weekly">4-Weekly</option>
            <option value="pcm">Calendar Monthly (PCM)</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mi-source">Payment Source</Label>
          <select
            id="mi-source"
            name="paymentSource"
            defaultValue="tenant"
            className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
          >
            <option value="tenant">Tenant Direct</option>
            <option value="housing_benefit">Housing Benefit / UC</option>
            <option value="mixed">Mixed (Benefit + Top-up)</option>
          </select>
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
            defaultValue="DPS / Scheme"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="mi-notes">Tenancy Notes</Label>
        <Textarea id="mi-notes" name="notes" rows={2} />
      </div>
      {state?.message && !state.ok ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Moving In..." : "Start Tenancy"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function EditTenancyDialog({
  tenancy,
  activeCurrency,
  fxRates,
  trigger,
}: {
  tenancy: Tenancy
  activeCurrency: CurrencyCode
  fxRates: FxRates
  trigger?: React.ReactElement
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [vacating, startVacate] = React.useTransition()
  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await updateTenancyAction(prev, fd)
      if (res.ok) {
        setOpen(false)
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger render={trigger} />
      ) : (
        <DialogTrigger
          render={
            <Button size="xs" variant="outline">
              <Edit3 className="size-3" />
              Edit Tenancy
            </Button>
          }
        />
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Tenancy ({tenancy.displayName})</DialogTitle>
          <DialogDescription>
            Add/update co-tenants, give notice, or edit deposit details without breaking
            cumulative ledger history.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="tenancyId" value={tenancy.id} />
          <div className="space-y-1.5">
            <Label htmlFor="et-names">Tenant Name(s) (separate with &amp;)</Label>
            <Input
              id="et-names"
              name="tenantNamesRaw"
              defaultValue={tenancy.displayName}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="et-status">Status</Label>
              <select
                id="et-status"
                name="status"
                defaultValue={tenancy.status}
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                <option value="active">Active</option>
                <option value="notice_given">Notice Given</option>
                <option value="ended">Ended (Vacated)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="et-notice">Notice / Leaving Date</Label>
              <Input
                id="et-notice"
                name="noticeLeaveDate"
                type="date"
                defaultValue={tenancy.noticeLeaveDate ?? ""}
                className="font-mono"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="et-rent">
                Weekly Rent ({CURRENCY_META[activeCurrency].symbol})
              </Label>
              <Input
                id="et-rent"
                name="weeklyRentMajor"
                type="number"
                step="0.01"
                defaultValue={formatMajorInput(
                  tenancy.weeklyRentMinorGbp,
                  activeCurrency,
                  fxRates
                )}
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="et-dep">Bond / Deposit</Label>
              <Input
                id="et-dep"
                name="depositMajor"
                type="number"
                step="0.01"
                defaultValue={formatMajorInput(
                  tenancy.depositMinorGbp,
                  activeCurrency,
                  fxRates
                )}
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
                      tenancy.noticeLeaveDate || "2021-02-18"
                    )
                    setOpen(false)
                    router.refresh()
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
      </DialogContent>
    </Dialog>
  )
}
