"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Edit2, PauseCircle, Plus, Trash2 } from "lucide-react"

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
  createBusinessAction,
  deleteBusinessAction,
  updateBusinessAction,
} from "@/features/businesses/actions"
import type { RoomWithHierarchy } from "@/features/locations/types"
import type { Business } from "@/lib/mock-db/types"

export function BusinessFormDialog({
  roomsWithHierarchy,
  existingBusiness,
  trigger,
}: {
  roomsWithHierarchy: RoomWithHierarchy[]
  existingBusiness?: Business
  trigger?: React.ReactElement
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const isEdit = Boolean(existingBusiness)
  const serverAction = isEdit ? updateBusinessAction : createBusinessAction
  const [state, formAction, pending] = React.useActionState(
    async (
      prev: { ok: boolean; message?: string } | null,
      formData: FormData
    ) => {
      const res = await serverAction(prev, formData)
      if (res?.ok) {
        setOpen(false)
        router.refresh()
      }
      return res
    },
    null
  )

  const selectableRooms = roomsWithHierarchy.filter(
    (item) =>
      !item.occupantBusiness ||
      item.occupantBusiness.id === existingBusiness?.id
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button size="sm" variant={isEdit ? "outline" : "default"}>
              {isEdit ? (
                <>
                  <Edit2 className="size-3.5" />
                  Edit Business
                </>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  New Business
                </>
              )}
            </Button>
          )
        }
      />

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? `Update ${existingBusiness?.code} · ${existingBusiness?.name}`
              : "Register New Business Unit"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update business details, start open date, status, or reassign to a different room in memory."
              : "Assign a new business microservice to an available Address → Building → Room."}
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-3">
          {existingBusiness ? (
            <input type="hidden" name="id" value={existingBusiness.id} />
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="biz-code">Service Code</Label>
              <Input
                id="biz-code"
                name="code"
                defaultValue={existingBusiness?.code ?? "BIZ-06"}
                required
                className="font-mono uppercase"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="biz-name">Business Name</Label>
              <Input
                id="biz-name"
                name="name"
                defaultValue={existingBusiness?.name ?? ""}
                placeholder="e.g. Bishopsgate Studio Annex"
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="biz-category">Category / Sector</Label>
              <Input
                id="biz-category"
                name="category"
                defaultValue={existingBusiness?.category ?? "Retail & Services"}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="biz-openDate">Open / Start Date</Label>
              <Input
                id="biz-openDate"
                name="openDate"
                type="date"
                defaultValue={existingBusiness?.openDate ?? "2026-11-01"}
                required
                className="font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="biz-room">
              Assigned Location (Address → Building → Room)
            </Label>
            {selectableRooms.length === 0 ? (
              <div className="border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
                All rooms are currently occupied. Add a new room on the Locations page
                first.
              </div>
            ) : (
              <select
                id="biz-room"
                name="roomId"
                defaultValue={
                  existingBusiness?.roomId ?? selectableRooms[0]?.room.id ?? ""
                }
                required
                className="flex h-8 w-full border border-input bg-background px-2 text-xs"
              >
                {selectableRooms.map(({ address, building, room }) => (
                  <option key={room.id} value={room.id}>
                    {address.label} → {building.code} → {room.roomNumber} (
                    {room.floor})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="biz-manager">Manager</Label>
              <Input
                id="biz-manager"
                name="managerName"
                defaultValue={existingBusiness?.managerName ?? ""}
                placeholder="Manager name"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="biz-tax">VAT / Tax Rate (%)</Label>
              <Input
                id="biz-tax"
                name="taxRatePercent"
                type="number"
                step="0.5"
                min="0"
                max="100"
                defaultValue={
                  existingBusiness ? existingBusiness.taxRateBps / 100 : 20
                }
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="biz-status">Status</Label>
              <select
                id="biz-status"
                name="status"
                defaultValue={existingBusiness?.status ?? "active"}
                className="flex h-8 w-full border border-input bg-background px-2 text-xs"
              >
                <option value="active">Active</option>
                <option value="pre_launch">Pre-Launch</option>
                <option value="paused">Paused / Archived</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="biz-desc">Operational Scope</Label>
            <Textarea
              id="biz-desc"
              name="description"
              rows={2}
              defaultValue={existingBusiness?.description ?? ""}
              placeholder="Short summary for A4 report header..."
            />
          </div>

          {state?.message ? (
            <p
              className={
                state.ok
                  ? "text-xs text-emerald-600 dark:text-emerald-400"
                  : "text-xs text-destructive"
              }
            >
              {state.message}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={pending || selectableRooms.length === 0}
            >
              {pending
                ? "Saving..."
                : isEdit
                  ? "Save Changes"
                  : "Create Business"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteBusinessDialog({
  business,
  entryCount,
}: {
  business: Business
  entryCount: number
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function handleAction(mode: "archive" | "permanent") {
    setBusy(true)
    setError(null)
    const res = await deleteBusinessAction(business.id, mode)
    setBusy(false)
    if (!res.ok) {
      setError(res.message ?? "Action failed.")
      return
    }
    setOpen(false)
    if (mode === "permanent") {
      router.push("/")
    }
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant="destructive">
            <Trash2 className="size-3.5" />
            Remove
          </Button>
        }
      />

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remove {business.name}?</DialogTitle>
          <DialogDescription>
            This business currently holds{" "}
            <strong className="text-foreground">{entryCount}</strong> ledger entries in
            memory. Choose whether to pause it (preserving history in A4 reports) or
            permanently remove it and free its room.
          </DialogDescription>
        </DialogHeader>

        {error ? <p className="text-xs text-destructive">{error}</p> : null}

        <div className="flex flex-col gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => handleAction("archive")}
            className="justify-start"
          >
            <PauseCircle className="size-4" />
            Pause / Archive Business (Keep Reports History)
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={busy}
            onClick={() => handleAction("permanent")}
            className="justify-start"
          >
            <Trash2 className="size-4" />
            Permanently Delete from Memory &amp; Free Room
          </Button>
        </div>

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}
