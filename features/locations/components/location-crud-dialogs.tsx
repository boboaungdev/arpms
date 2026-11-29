"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Building, DoorOpen, MapPin, Plus, Trash2 } from "lucide-react"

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
import {
  createAddressAction,
  createBuildingAction,
  createRoomAction,
  deleteAddressAction,
  deleteBuildingAction,
  deleteRoomAction,
} from "@/features/locations/actions"
import { CURRENCY_META } from "@/lib/format/money"
import type {
  Address,
  Building as BuildingType,
  CurrencyCode,
} from "@/lib/mock-db/types"

export function AddAddressDialog() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [state, formAction, pending] = React.useActionState(
    async (
      prev: { ok: boolean; message?: string } | null,
      formData: FormData
    ) => {
      const res = await createAddressAction(prev, formData)
      if (res?.ok) {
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
            <MapPin className="size-3.5" />
            Add Address
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Physical Property Address</DialogTitle>
          <DialogDescription>
            Create a new site address to house buildings, rooms, and businesses.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="addr-label">Site Label</Label>
            <Input
              id="addr-label"
              name="label"
              placeholder="e.g. Soho Media Yard"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="addr-street">Street Address</Label>
            <Input
              id="addr-street"
              name="street"
              placeholder="e.g. 42 Wardour Street"
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="addr-city">City</Label>
              <Input id="addr-city" name="city" defaultValue="London" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="addr-post">Postcode</Label>
              <Input id="addr-post" name="postcode" defaultValue="W1D 6QT" required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="addr-country">Country</Label>
            <Input
              id="addr-country"
              name="country"
              defaultValue="United Kingdom"
              required
            />
          </div>
          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Saving..." : "Create Address"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AddBuildingDialog({ addresses }: { addresses: Address[] }) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [state, formAction, pending] = React.useActionState(
    async (
      prev: { ok: boolean; message?: string } | null,
      formData: FormData
    ) => {
      const res = await createBuildingAction(prev, formData)
      if (res?.ok) {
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
            <Building className="size-3.5" />
            Add Building
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Building Under Address</DialogTitle>
          <DialogDescription>
            Buildings group multiple rooms/units at the same street address.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="bld-addr">Parent Address</Label>
            <select
              id="bld-addr"
              name="addressId"
              required
              className="flex h-8 w-full border border-input bg-background px-2 text-xs"
            >
              {addresses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label} ({a.street})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="bld-code">Code</Label>
              <Input id="bld-code" name="code" placeholder="BLD-D" required />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="bld-name">Building Name</Label>
              <Input
                id="bld-name"
                name="name"
                placeholder="Building D — Courtyard"
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bld-floors">Floors</Label>
            <Input
              id="bld-floors"
              name="floors"
              type="number"
              min="1"
              defaultValue={2}
            />
          </div>
          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Saving..." : "Create Building"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AddRoomDialog({
  buildings,
  addresses,
  activeCurrency,
}: {
  buildings: BuildingType[]
  addresses: Address[]
  activeCurrency: CurrencyCode
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [state, formAction, pending] = React.useActionState(
    async (
      prev: { ok: boolean; message?: string } | null,
      formData: FormData
    ) => {
      const res = await createRoomAction(prev, formData)
      if (res?.ok) {
        setOpen(false)
        router.refresh()
      }
      return res
    },
    null
  )

  const addrMap = new Map(addresses.map((a) => [a.id, a]))
  const symbol = CURRENCY_META[activeCurrency].symbol

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <DoorOpen className="size-3.5" />
            Add Room / Unit
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Room / Business Unit</DialogTitle>
          <DialogDescription>
            Each room can host one independent business with its own open date and rent.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="rm-bld">Building</Label>
            <select
              id="rm-bld"
              name="buildingId"
              required
              className="flex h-8 w-full border border-input bg-background px-2 text-xs"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {addrMap.get(b.addressId)?.label} → {b.code} ({b.name})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rm-num">Room Label</Label>
              <Input
                id="rm-num"
                name="roomNumber"
                placeholder="e.g. Room 4"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rm-floor">Floor</Label>
              <Input
                id="rm-floor"
                name="floor"
                defaultValue="Ground Floor"
                required
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rm-area">Area (m²)</Label>
              <Input
                id="rm-area"
                name="areaSqm"
                type="number"
                min="5"
                defaultValue={60}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rm-rent">
                Monthly Rent ({activeCurrency} {symbol})
              </Label>
              <Input
                id="rm-rent"
                name="monthlyRentMajor"
                type="number"
                step="0.01"
                min="0"
                defaultValue="1800.00"
                className="font-mono"
              />
            </div>
          </div>
          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Saving..." : "Create Room"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteLocationButton({
  kind,
  id,
  label,
}: {
  kind: "address" | "building" | "room"
  id: string
  label: string
}) {
  const router = useRouter()
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function onDelete() {
    setBusy(true)
    setError(null)
    const res =
      kind === "address"
        ? await deleteAddressAction(id)
        : kind === "building"
          ? await deleteBuildingAction(id)
          : await deleteRoomAction(id)
    setBusy(false)
    if (!res.ok) {
      setError(res.message ?? "Cannot remove item.")
      return
    }
    router.refresh()
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      {error ? <span className="text-[11px] text-destructive">{error}</span> : null}
      <Button
        size="icon-xs"
        variant="ghost"
        disabled={busy}
        onClick={onDelete}
        title={`Delete ${label}`}
      >
        <Trash2 className="size-3 text-destructive" />
      </Button>
    </div>
  )
}
